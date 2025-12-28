/*
  ACE-Korean Book Info Plugin
  - Author: Nero-kk (Modified by Gemini)
  - Version: 1.2.9
  - Description: 
    1. Auto Note Mover 연동 최적화: 파일 이름 변경 후 내용을 수정하는 'Rename First' 전략 적용 및 태그에서 # 제거.
    2. Gemini AI 연동: Yes24에 책 소개가 없을 경우 '출판사 마케팅 팀장' 페르소나로 10줄 내외 핵심 요약 기능 추가.
    3. 검색 정확도 개선: 부정한 API 대신 Yes24 정식 검색 결과 페이지를 직접 크롤링하여 정확한 도서 매칭.
    4. 사용자 편의성 강화: 설정 메뉴 전체 한글화, API 연결 테스트, 모델 목록 불러오기 및 자동 입력 기능 탑재.
    5. 속성(Properties) 확장: created 외에 updated(실행 시점 시간), aliases(별칭) 속성 자동 생성.
    6. 파싱 로직 안정화: 책 소개 및 목차 파싱 방식을 초기 버전의 안정적인 구조로 롤백 및 유지.
*/

const {
  Plugin,
  PluginSettingTab,
  Setting,
  requestUrl,
  Notice,
  stringifyYaml
} = require("obsidian");

// ----------------------------------------------------------------
// 1. 기본 설정값
// ----------------------------------------------------------------
const DEFAULT_SETTINGS = {
  statusSetting: "🟧 읽는 중",
  myRateSetting: "0",
  bookNoteSetting: "❌",
  defaultTag: "📚독서",
  toggleTitle: true,
  toggleIntroduction: false,
  toggleIndex: false,
  apiKey: "",
  modelName: "gemini-1.5-flash"
};

// ----------------------------------------------------------------
// 2. 유틸리티 및 API 함수
// ----------------------------------------------------------------

const cleanText = (text) => (text ? text.trim().replace(/\s+/g, " ") : "");
const titlePipeline = (title) => {
  if (!title) return "";
  return title.replace(/\(.*\)/gi, "").replace(/\[.*\]/gi, "").replace(":", "：").replace("?", "？").trim();
};

// Gemini API 호출 함수 (요약용)
const getGeminiSummary = async (apiKey, modelName, title, author) => {
  try {
      if (!apiKey) return "";
      const cleanModel = modelName.replace("models/", "");
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${cleanModel}:generateContent?key=${apiKey}`;
      
      const prompt = `책 제목: ${title}\n저자: ${author}\n\n너는 이 책의 출판사 마케팅 부서 팀장이야. 위 책에 대한 소개가 서점 사이트에 없어서 네가 대신 작성해야 해. 너에 대한 소개나 이야기는 제외하고, 이 책의 저자가 독자에게 전하고 싶은 핵심 내용만을 파악해서 독자가 흥미를 느낄 수 있도록 '10줄 내외'로 간결하게 요약해서 설명해줘. 반드시 한국어로 작성해줘. 문장은 명확하게 끝맺어줘.`;

      const response = await requestUrl({
          url: url,
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });

      if (response.status >= 400) return "";
      return response.json.candidates[0].content.parts[0].text.trim();
  } catch (error) {
      console.error("Gemini 호출 중 오류:", error);
      return "";
  }
};

// Yes24 검색
const getBookUrl = async (bookName) => {
  const encodedName = encodeURIComponent(bookName);
  try {
      const response = await requestUrl({
          url: `https://www.yes24.com/Product/Search?domain=ALL&query=${encodedName}`,
          headers: { "User-Agent": "Mozilla/5.0" }
      });
      const parser = new DOMParser();
      const html = parser.parseFromString(response.text, "text/html");
      
      const linkEl = html.querySelector("#yesSchList li .item_info a.gd_name") || 
                     html.querySelector(".info_row.info_name a.gd_name") ||
                     html.querySelector("#yesSchList a.gd_name");
      
      if (linkEl) {
          const url = linkEl.getAttribute("href");
          return { ok: true, url };
      }
      return { ok: false };
  } catch (err) {
      console.error("검색 중 오류:", err);
      return { ok: false };
  }
};

// ----------------------------------------------------------------
// 3. 책 상세 정보 파싱
// ----------------------------------------------------------------

const getBookInfoResult = async (params) => {
  const { bookUrl, defaultTag, status, myRate, bookNote, toggleTitle, toggleIntroduction, toggleIndex, apiKey, modelName } = params;
  try {
      const response = await requestUrl({
          url: `https://www.yes24.com${bookUrl}`,
          headers: { "User-Agent": "Mozilla/5.0" }
      });
      const parser = new DOMParser();
      const html = parser.parseFromString(response.text, "text/html");

      // 제목
      const mainTitle = html.querySelector(".gd_name")?.textContent || "";
      const subTitle = html.querySelector(".gd_nameE")?.textContent || "";
      const title = subTitle ? `${titlePipeline(mainTitle)}：${titlePipeline(subTitle)}` : titlePipeline(mainTitle);

      // 저자
      const authors = [];
      html.querySelectorAll(".gd_auth a").forEach(a => authors.push(cleanText(a.textContent)));
      const uniqueAuthors = [...new Set(authors.filter(a => a && a !== "저"))];

      // 카테고리/태그
      const tags = [defaultTag];
      html.querySelectorAll("#infoset_goodsCate li a").forEach(a => tags.push(cleanText(a.textContent)));
      const uniqueTags = [...new Set(tags.filter(t => t))];

      // 페이지 및 출판일
      const infoTable = html.querySelector("#infoset_specific table");
      let page = 0;
      if (infoTable) {
          infoTable.querySelectorAll("tr").forEach(row => {
              const head = row.querySelector("th")?.textContent || "";
              if (head.includes("쪽수") || head.includes("형태")) {
                  const val = row.querySelector("td")?.textContent || "";
                  page = parseInt(val.split("|")[0].replace(/[^0-9]/g, "")) || 0;
              }
          });
      }
      const pubDateRaw = html.querySelector(".gd_date")?.textContent || "";
      const publishDate = pubDateRaw.replace(/[^0-9]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

      // 이미지
      const coverUrl = html.querySelector(".gd_img img")?.getAttribute("src") || "";

      // 책 소개 파싱
      const introEl = html.querySelector("#infoset_introduce .infoWrap_txt div") || html.querySelector("#infoset_introduce .infoWrap_txt");
      let introduction = introEl ? introEl.textContent
          .replace(/(<br>|<br\/>|<br \/>)/g, "\n")
          .replace(/(<b>|<B>|<\/b>|<\/B>|\[|\]|\*|\#)/g, "")
          .split("\n").map((line) => line.trim()).filter(line => line).join("\n") : "";

      if (toggleIntroduction && (!introduction || introduction.length < 10)) {
          new Notice("🤖 상세 소개가 부족하여 Gemini가 요약 중입니다...");
          const aiSummary = await getGeminiSummary(apiKey, modelName, title, uniqueAuthors.join(", "));
          if (aiSummary) introduction = `> [!AI 요약] Gemini가 작성한 소개입니다.\n${aiSummary}`;
      }

      // 목차 파싱
      const indexEl = html.querySelector("#infoset_toc .infoWrap_txt");
      const index = indexEl ? indexEl.textContent
          .replace(/(<br>|<br\/>|<br \/>)/g, "\n")
          .replace(/(<b>|<B>|<\/b>|<\/B>|\[|\]|\*|\#)/g, "")
          .split("\n").map((line) => line.trim()).filter(line => line).join("\n") : "목차 정보 없음";

      // 날짜 및 시간 포맷 함수
      const getLinkDate = (dateStr) => {
          const date = dateStr ? new Date(dateStr) : new Date();
          if (isNaN(date.getTime())) return "[[알 수 없음]]";
          const days = ['일', '월', '화', '수', '목', '금', '토'];
          return `[[${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}(${days[date.getDay()]})]]`;
      };

      const getNowDateTime = () => {
          const now = new Date();
          const yyyy = now.getFullYear();
          const mm = String(now.getMonth() + 1).padStart(2, '0');
          const dd = String(now.getDate()).padStart(2, '0');
          const hh = String(now.getHours()).padStart(2, '0');
          const min = String(now.getMinutes()).padStart(2, '0');
          return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
      };

      const frontmatter = {
          up: [],
          related: null,
          created: getLinkDate(),
          updated: getNowDateTime(), // 플러그인 작동 시점 기준 시간 추가
          aliases: [], // 별칭 속성 공란 추가
          tags: ["Book", "Sources", ...uniqueTags.map(t => t.replace(/#/g, ""))],
          title: title,
          author: uniqueAuthors.join(", "),
          category: uniqueTags[1] || "",
          total_page: page,
          publish_date: getLinkDate(publishDate),
          cover_url: coverUrl,
          encountered: getLinkDate(),
          status: ["🟧 읽는 중", "🟩 완료"],
          start_read_date: getLinkDate(),
          finish_read_date: getLinkDate(),
          my_rate: +myRate,
          book_note: bookNote,
          "in": ["[[Books]]", "[[Sources]]"]
      };

      const mainContent = `---
${stringifyYaml(frontmatter)}---
${toggleTitle ? `\n# ${title}` : ""}
${toggleIntroduction ? `\n\n## 책소개\n${introduction}` : ""}
${toggleIndex ? `\n\n## 목차\n${index}` : ""}`;

      return {
          ok: true,
          book: {
              title: title.replace(/[\\/:*?"<>|]/g, " "),
              main: mainContent
          }
      };
  } catch (err) {
      console.error("데이터 파싱 실패:", err);
      return { ok: false, error: err.message };
  }
};

// ----------------------------------------------------------------
// 4. 플러그인 메인 클래스
// ----------------------------------------------------------------

module.exports = class KrBookInfo extends Plugin {
  async onload() {
      await this.loadSettings();
      this.addCommand({
          id: "add-book-info",
          name: "Add Book Info (ACE)",
          icon: "book-open",
          callback: async () => await this.addBookInfoToActiveFile()
      });
      this.addRibbonIcon("book-open", "Add Book Info", async () => await this.addBookInfoToActiveFile());
      this.addSettingTab(new KrBookInfoSettingTab(this.app, this));
  }

  async addBookInfoToActiveFile() {
      const file = this.app.workspace.getActiveFile();
      if (!file || file.extension !== "md") {
          new Notice("⚠️ 마크다운 파일을 열고 실행해 주세요.");
          return;
      }

      new Notice("🔍 정보를 찾는 중...");
      const urlResult = await getBookUrl(file.basename);
      
      if (!urlResult.ok) {
          new Notice("❌ 책을 찾을 수 없습니다. 파일 이름을 확인해 주세요.");
          return;
      }

      const infoResult = await getBookInfoResult({ bookUrl: urlResult.url, ...this.settings });
      if (!infoResult.ok) {
          new Notice(`❌ 정보를 가져오지 못했습니다: ${infoResult.error}`);
          return;
      }

      const currentText = await this.app.vault.read(file);
      const newPath = `${file.parent.path}/${infoResult.book.title}.md`;

      try {
          await this.app.fileManager.renameFile(file, newPath);
      } catch (e) {
          console.log("Rename skipped: File might already exist.");
      }

      await this.app.vault.modify(file, infoResult.book.main + "\n\n" + currentText);
      new Notice("✅ 도서 정보 업데이트 성공!");
  }

  async loadSettings() { this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData()); }
  async saveSettings() { await this.saveData(this.settings); }
};

// ----------------------------------------------------------------
// 5. 설정 탭
// ----------------------------------------------------------------

class KrBookInfoSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
      super(app, plugin);
      this.plugin = plugin;
  }
  display() {
      const { containerEl } = this;
      containerEl.empty();
      
      containerEl.createEl("h2", { text: "기본 설정" });
      new Setting(containerEl).setName("Tags").setDesc("기본 태그 (예: 독서)").addText(t => t.setValue(this.plugin.settings.defaultTag).onChange(async v => { this.plugin.settings.defaultTag = v; await this.plugin.saveSettings(); }));
      new Setting(containerEl).setName("상태 (Status)").addText(t => t.setValue(this.plugin.settings.statusSetting).onChange(async v => { this.plugin.settings.statusSetting = v; await this.plugin.saveSettings(); }));
      new Setting(containerEl).setName("내 평점 (My Rate)").addText(t => t.setValue(this.plugin.settings.myRateSetting).onChange(async v => { this.plugin.settings.myRateSetting = v; await this.plugin.saveSettings(); }));

      containerEl.createEl("h2", { text: "Gemini AI 설정" });
      new Setting(containerEl).setName("API Key").addText(t => t.setValue(this.plugin.settings.apiKey).onChange(async v => { this.plugin.settings.apiKey = v.trim(); await this.plugin.saveSettings(); }));
      new Setting(containerEl).setName("모델 이름").addText(t => {
          this.modelInput = t;
          t.setValue(this.plugin.settings.modelName).onChange(async v => { this.plugin.settings.modelName = v.trim(); await this.plugin.saveSettings(); });
      });

      const listDiv = containerEl.createDiv({ cls: "model-list-container" });
      listDiv.style.display = "none";
      listDiv.style.padding = "10px";
      listDiv.style.border = "1px solid var(--background-modifier-border)";
      listDiv.style.borderRadius = "5px";

      new Setting(containerEl).setName("모델 목록 보기").addToggle(tog => tog.onChange(async v => {
          if (v) {
              if (!this.plugin.settings.apiKey) { new Notice("⚠️ API Key가 필요합니다."); tog.setValue(false); return; }
              new Notice("⏳ 목록 불러오는 중...");
              try {
                  const res = await requestUrl(`https://generativelanguage.googleapis.com/v1beta/models?key=${this.plugin.settings.apiKey}`);
                  listDiv.empty();
                  listDiv.style.display = "block";
                  res.json.models.filter(m => m.supportedGenerationMethods.includes("generateContent")).forEach(m => {
                      const name = m.name.replace("models/", "");
                      const b = listDiv.createEl("button", { text: name });
                      b.style.display = "block"; b.style.width = "100%"; b.style.marginBottom = "5px"; b.style.textAlign = "left";
                      b.onclick = async () => {
                          this.plugin.settings.modelName = name; await this.plugin.saveSettings();
                          this.modelInput.setValue(name); new Notice(`✅ ${name} 적용됨`);
                      };
                  });
              } catch (e) { new Notice("❌ 목록 호출 실패"); tog.setValue(false); }
          } else { listDiv.style.display = "none"; }
      }));

      containerEl.createEl("h2", { text: "기능 토글" });
      new Setting(containerEl).setName("제목 표시").addToggle(t => t.setValue(this.plugin.settings.toggleTitle).onChange(async v => { this.plugin.settings.toggleTitle = v; await this.plugin.saveSettings(); }));
      new Setting(containerEl).setName("책 소개 표시 (없으면 AI)").addToggle(t => t.setValue(this.plugin.settings.toggleIntroduction).onChange(async v => { this.plugin.settings.toggleIntroduction = v; await this.plugin.saveSettings(); }));
      new Setting(containerEl).setName("목차 표시").addToggle(t => t.setValue(this.plugin.settings.toggleIndex).onChange(async v => { this.plugin.settings.toggleIndex = v; await this.plugin.saveSettings(); }));
  }
};