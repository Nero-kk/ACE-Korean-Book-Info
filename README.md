
# 📚ReadMe, ACE-Korean Book Info Plugin

**Yes24 도서 정보 크롤링 & Gemini AI 요약 플러그인**

이 플러그인은 **Yes24**에서 도서 정보를 검색하여 옵시디언(Obsidian) 노트에 메타데이터와 책 소개를 자동으로 입력해주는 도구입니다. 특히 **ACE 프레임워크**와 **Auto Note Mover** 플러그인을 사용하는 환경에 최적화되어 있으며, 책 소개가 부족할 경우 **Google Gemini AI**가 자동으로 핵심 내용을 요약해주는 지능형 기능을 탑재하고 있습니다.

## ✨ 주요 기능 (Features)

1. **📖 Yes24 도서 정보 검색 & 파싱**
    
    - 파일 이름을 기준으로 Yes24에서 책을 검색합니다.
        
    - 책 표지, 저자, 출판일, 쪽수, 카테고리 등 상세 정보를 YAML Frontmatter에 자동으로 입력합니다.
        
    - 불안정한 API 대신 실제 웹페이지 검색 결과를 분석하여 정확도를 높였습니다.
        
2. **🤖 Gemini AI 자동 요약 (Marketing Persona)**
    
    - 서점 사이트에 책 소개가 없거나 내용이 너무 부실할 경우, **Gemini AI**가 자동으로 작동합니다.
        
    - '출판사 마케팅 팀장' 페르소나를 장착한 AI가 독자의 흥미를 끌 수 있는 **10줄 내외의 핵심 요약**을 작성해 줍니다.
        
3. **📂 Auto Note Mover 연동 최적화**
    
    - 파일이 생성되자마자 폴더로 이동되지 않는 문제를 해결했습니다.
        
    - **'Rename First' 전략:** 파일 이름을 먼저 확정한 뒤 내용을 입력하여 자동 분류 플러그인이 완벽하게 작동하도록 설계되었습니다.
        
    - 태그 입력 시 `#` 기호를 자동으로 제거하여 분류 오류를 방지합니다.
        
4. **⚡ 사용자 편의성 강화**
    
    - **한글화된 설정 메뉴:** 모든 설정 화면이 직관적인 한국어로 제공됩니다.
        
    - **연결 테스트 버튼:** API 키 입력 후 버튼 하나로 Gemini 연결 상태를 즉시 확인할 수 있습니다.
        
    - **모델 목록 자동 로드:** 내 API 키로 사용 가능한 Gemini 모델 목록을 불러와서 클릭 한 번으로 적용할 수 있습니다.
        
5. **🛠 ACE 프레임워크 속성 지원**
    
    - `created` (생성일), `updated` (정보 갱신일), `aliases` (별칭) 등 관리에 필요한 속성을 자동으로 생성합니다.
        

---

## 🚀 설치 방법 (Installation)

이 플러그인은 베타 버전이므로 **BRAT** 플러그인을 통해 설치해야 합니다.

1. Obsidian 커뮤니티 플러그인에서 **BRAT**을 설치하고 활성화합니다.
    
2. BRAT 설정으로 이동하여 **Add Beta plugin**을 클릭합니다.
    
3. 아래 GitHub 저장소 주소를 입력합니다:
    
    ```
    https://github.com/Nero-kk/ACE-Korean-Book-Info
    ```
    
4. **Add Plugin**을 클릭하면 설치가 완료됩니다.
    
5. 커뮤니티 플러그인 목록에서 **ACE-Korean Book Info**를 찾아 활성화하세요.
    

---

## ⚙️ 설정 가이드 (Settings)

플러그인 설정 탭에서 다음 항목들을 세팅할 수 있습니다.

### 1. 기본 설정

- **Tags:** 도서 노트 생성 시 기본으로 입력될 태그 (예: `📚독서`)
    
- **상태 (Status):** 독서 상태 기본값 (예: `🟧 읽는 중`, `🟩 완료`)
    
- **내 평점:** 기본 평점 점수
    

### 2. Gemini AI 설정 (필수 권장)

책 소개 요약 기능을 사용하려면 Google Gemini API 키가 필요합니다.

- **API Key:** [Google AI Studio](https://aistudio.google.com/)에서 발급받은 키를 입력하세요.
    
- **모델 이름:** 사용할 모델을 입력합니다 (기본값: `gemini-1.5-flash`).
    
    - _Tip:_ **'연결 테스트'** 버튼을 눌러 작동 여부를 확인하세요.
        
    - _Tip:_ **'모델 목록 보기'** 스위치를 켜면 사용 가능한 모델을 바로 선택할 수 있습니다.
        

### 3. 기능 토글

- **제목 / 책 소개 / 목차 표시:** 본문에 해당 내용을 표시할지 여부를 선택합니다.
    

---

## 📝 사용 방법 (Usage)

1. 새 노트를 만들고 파일 제목을 **책 제목**으로 설정합니다. (예: `마지막 몰입`)
    
2. `Cmd/Ctrl + P`를 눌러 명령어 팔레트를 엽니다.
    
3. **Add Book Info (ACE)** 명령어를 실행합니다. (또는 리본 아이콘 클릭)
    
4. 자동으로 정보를 검색하고, 파일 이름을 정리한 뒤 내용을 채워 넣습니다.
    

---

## 🧑‍💻 제작자 (Author)

**Nero-kk (Jinwon Kim)**

- Obsidian과 PKM(Personal Knowledge Management)에 깊은 관심을 가지고, 나만의 생산성 시스템을 구축하고 있습니다.
    
- 반복되는 작업을 자동화하고, '제2의 두뇌'를 만드는 과정에 필요한 도구들을 직접 수정하고 개발합니다.
    

📬 **Github:** [https://github.com/Nero-kk](https://github.com/Nero-kk)

## 💰 후원

이 플러그인이 도움이 되셨다면 후원을 고려해주세요!

- ☕ [Buy Me a Coffee](https://buymeacoffee.com/nerokk)
- ⭐ GitHub에서 Star 주기

---
## 🙏 감사의 말

- [Obsidian](https://obsidian.md/) - 최고의 노트 앱
- [Google Gemini](https://ai.google.dev/) - 강력한 AI API
- 모든 사용자와 기여자분들께 감사드립니다!

---

## 📞 문의

- GitHub Issues: [이슈 페이지](https://github.com/Nero-KK/smart-chat-gemini/issues)
- GitHub: [@Nero-KK](https://github.com/Nero-KK)

---

<p align="center"> Made with ❤️ by <a href="https://github.com/Nero-KK">Nero-KK</a> </p>
