;(() => {
  "use strict"

  const STORAGE_KEY = "tally_daitai_demo_v1"
  const FS_DB_NAME = "tally_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "save_dir_handle"
  const FS_DATA_FILENAME = "tally-daitai-data.json"

  const CATEGORY_OPTIONS = ["問い合わせ・見積", "採用・応募", "社内申請", "イベント・調査"]
  const STATUS_OPTIONS = ["公開中", "下書き", "受付終了"]

  function createSeedState() {
    return {
      forms: [
        {
          id: "TLY-101",
          name: "法人向けSaaS導入見積り・要件ヒアリング",
          category: "問い合わせ・見積",
          status: "公開中",
          owner: "法人営業部・高橋 誠",
          welcomeHeading:
            "ご検討内容に応じて必要な設問だけを表示します（最短30秒で概算条件を確認）",
          questionsText: [
            "今回のお問い合わせ種別を選んでください|新規導入の見積り->Q2,既存プランの変更->Q3,資料ダウンロードのみ->完了",
            "想定されているご利用人数を教えてください|1〜10名,11〜50名,51〜200名,201名以上",
            "導入・切替を希望される時期はいつ頃ですか？|今月中（急ぎ）,1〜3ヶ月以内,半年以内,情報収集中",
            "現在お使いのツール名やご要望があればご記入ください|",
          ].join("\n"),
          completionMessage:
            "お問い合わせを受け付けました。ご回答の条件をもとに1営業日以内に見積書・提案資料をお送りします。",
          updatedAt: "2026-04-16 14:20",
        },
        {
          id: "TLY-102",
          name: "中途採用（エンジニア・営業）カジュアル面談応募",
          category: "採用・応募",
          status: "公開中",
          owner: "人事採用チーム・中村 彩香",
          welcomeHeading: "ご希望職種に合わせて質問項目が自動で切り替わります",
          questionsText: [
            "応募・面談を希望する職種を選んでください|Webエンジニア->Q2,法人セールス->Q3,カスタマーサクセス->Q3,オープンポジション->Q4",
            "実務経験が最も長い技術領域を教えてください|TypeScript / React,Go / Python バックエンド,AWS / インフラ構築,モバイルアプリ",
            "これまでの法人顧客折衝・提案経験年数は？|1年未満,1〜3年,3〜5年,5年以上",
            "カジュアル面談で特に聞いてみたいテーマがあればご記入ください|",
          ].join("\n"),
          completionMessage:
            "ご応募ありがとうございます！採用担当より2営業日以内に日程調整リンクをメールでお送りします。",
          updatedAt: "2026-04-15 17:05",
        },
        {
          id: "TLY-103",
          name: "情シス宛て：SaaSアカウント発行・PC貸与申請",
          category: "社内申請",
          status: "公開中",
          owner: "情報システム部・佐藤 健一",
          welcomeHeading: "申請区分を選ぶと、必要な確認項目だけが自動で表示されます",
          questionsText: [
            "申請する内容を選んでください|SaaSアカウント追加->Q2,貸与PCの交換・修理->Q3,退職に伴う権限停止->Q4",
            "発行を希望するSaaSを選んでください|Google Workspace,Slack,GitHub Enterprise,Salesforce",
            "PCの不具合・交換理由に最も近いものは？|動作が極端に重い,バッテリー劣化・充電不可,画面破損・物理故障,スペック不足",
            "対象者の氏名・部署・希望対応日をご記入ください|",
          ].join("\n"),
          completionMessage:
            "社内申請を受け付けました。受付番号を発行のうえ、情シス担当よりSlackにてご連絡します。",
          updatedAt: "2026-04-14 11:40",
        },
        {
          id: "TLY-104",
          name: "展示会ブース来場者アンケート＆個別デモ予約",
          category: "イベント・調査",
          status: "公開中",
          owner: "マーケティング部・小林 亮太",
          welcomeHeading:
            "ご来場ありがとうございます。ご希望の方には後日オンラインデモをご案内します",
          questionsText: [
            "本日のブースで最も関心を持たれたテーマは？|業務アプリの内製化,SaaSコスト削減事例,セキュリティ・権限設計,API連携・自動化",
            "30分のオンライン個別デモをご希望されますか？|はい（日程調整を希望）->Q3,いいえ（資料送付のみ）->完了",
            "個別デモでご希望の時間帯を教えてください|平日午前（10:00〜12:00）,平日午後（13:00〜17:00）,いつでも調整可能",
            "現在お困りの業務課題があればお聞かせください|",
          ].join("\n"),
          completionMessage:
            "ご回答ありがとうございました！ブース来場特典の導入事例集PDFをお送りいたします。",
          updatedAt: "2026-04-13 18:10",
        },
        {
          id: "TLY-105",
          name: "請求書・経理手続き 取引先お問い合わせ窓口",
          category: "問い合わせ・見積",
          status: "下書き",
          owner: "経理財務部・渡辺 美穂",
          welcomeHeading: "請求書再発行・振込先変更・インボイス番号確認などを一元受付します",
          questionsText: [
            "ご用件を選んでください|請求書の再発行・宛名修正->Q2,振込口座の変更手続き->Q3,適格請求書（インボイス）確認->完了",
            "対象の請求書発行月を教えてください|今月分,先月分,2ヶ月以上前",
            "貴社名・ご担当者名・対象請求番号をご記入ください|",
          ].join("\n"),
          completionMessage:
            "経理窓口にて受け付けました。確認のうえ、原則2営業日以内にメールにて回答いたします。",
          updatedAt: "2026-04-12 09:50",
        },
        {
          id: "TLY-106",
          name: "2026年Q1 顧客満足度（NPS）＆改善要望サーベイ",
          category: "イベント・調査",
          status: "受付終了",
          owner: "カスタマーサクセス部・鈴木 翔太",
          welcomeHeading: "サービス品質向上のため、率直なご意見をお聞かせください（全3〜4問）",
          questionsText: [
            "当社サービスを同僚や知人に薦めたいと思いますか？|強く薦めたい（9〜10点）->Q2,やや薦めたい（7〜8点）->Q2,改善が必要（0〜6点）->Q3",
            "特に評価いただいているポイントを教えてください|操作のわかりやすさ,導入スピードの速さ,サポート対応の丁寧さ,コストパフォーマンス",
            "最優先で改善してほしい領域を教えてください|管理画面の動作速度,スマホ表示の使いやすさ,外部ツール連携,マニュアル・FAQの充実",
            "追加のご要望やコメントがあれば自由にご記入ください|",
          ].join("\n"),
          completionMessage:
            "貴重なご回答をありがとうございました。いただいたご意見は次期ロードマップに反映いたします。",
          updatedAt: "2026-04-02 16:00",
        },
      ],
      templates: [
        {
          id: "TPL-01",
          name: "法人問い合わせ・目的別分岐セット",
          useCase: "問い合わせ・見積",
          questionsText: [
            "お問い合わせの目的を選んでください|新規導入の見積り->Q2,パートナー提携のご相談->Q3,資料請求のみ->完了",
            "想定ご利用規模を教えてください|〜10名,11〜50名,51名以上",
            "具体的なご相談内容をご記入ください|",
          ].join("\n"),
        },
        {
          id: "TPL-02",
          name: "採用応募・職種別ヒアリング分岐",
          useCase: "採用・応募",
          questionsText: [
            "希望職種を選んでください|エンジニア->Q2,ビジネス職->Q3",
            "得意な開発言語・フレームワークを教えてください|TypeScript,Python,Go,その他",
            "これまでの実績や応募動機をご記入ください|",
          ].join("\n"),
        },
        {
          id: "TPL-03",
          name: "顧客満足度・評価別フォロー分岐",
          useCase: "イベント・調査",
          questionsText: [
            "現在の満足度を教えてください|大変満足->Q2,満足->Q2,やや不満・改善希望->Q3",
            "特に気に入っている機能・点はどこですか？|使いやすさ,価格,サポート体制,機能充実度",
            "改善してほしい点を具体的にご記入ください|",
          ].join("\n"),
        },
      ],
      responses: [
        {
          id: "RES-701",
          formId: "TLY-101",
          formName: "法人向けSaaS導入見積り・要件ヒアリング",
          respondent: "株式会社青葉ロジスティクス 情報システム課",
          submittedAt: "2026-04-16 15:12",
          answers: [
            {
              questionIndex: 0,
              prompt: "今回のお問い合わせ種別を選んでください",
              answer: "新規導入の見積り",
            },
            {
              questionIndex: 1,
              prompt: "想定されているご利用人数を教えてください",
              answer: "51〜200名",
            },
            {
              questionIndex: 2,
              prompt: "導入・切替を希望される時期はいつ頃ですか？",
              answer: "1〜3ヶ月以内",
            },
            {
              questionIndex: 3,
              prompt: "現在お使いのツール名やご要望があればご記入ください",
              answer:
                "現在はGoogleフォームとExcelで手動集計しており、条件分岐とCSV出力を自動化したい。",
            },
          ],
          summary: [
            "Q1. 今回のお問い合わせ種別を選んでください → 新規導入の見積り",
            "Q2. 想定されているご利用人数を教えてください → 51〜200名",
            "Q3. 導入・切替を希望される時期はいつ頃ですか？ → 1〜3ヶ月以内",
            "Q4. 現在お使いのツール名やご要望があればご記入ください → 現在はGoogleフォームとExcelで手動集計しており、条件分岐とCSV出力を自動化したい。",
          ].join("\n"),
        },
        {
          id: "RES-702",
          formId: "TLY-101",
          formName: "法人向けSaaS導入見積り・要件ヒアリング",
          respondent: "大和精密工業株式会社 経営企画部",
          submittedAt: "2026-04-16 11:30",
          answers: [
            {
              questionIndex: 0,
              prompt: "今回のお問い合わせ種別を選んでください",
              answer: "新規導入の見積り",
            },
            {
              questionIndex: 1,
              prompt: "想定されているご利用人数を教えてください",
              answer: "11〜50名",
            },
            {
              questionIndex: 2,
              prompt: "導入・切替を希望される時期はいつ頃ですか？",
              answer: "今月中（急ぎ）",
            },
            {
              questionIndex: 3,
              prompt: "現在お使いのツール名やご要望があればご記入ください",
              answer: "展示会前のリード受付フォームを至急立ち上げたい。",
            },
          ],
          summary: [
            "Q1. 今回のお問い合わせ種別を選んでください → 新規導入の見積り",
            "Q2. 想定されているご利用人数を教えてください → 11〜50名",
            "Q3. 導入・切替を希望される時期はいつ頃ですか？ → 今月中（急ぎ）",
            "Q4. 現在お使いのツール名やご要望があればご記入ください → 展示会前のリード受付フォームを至急立ち上げたい。",
          ].join("\n"),
        },
        {
          id: "RES-703",
          formId: "TLY-101",
          formName: "法人向けSaaS導入見積り・要件ヒアリング",
          respondent: "株式会社ミナトデザイン 営業推進室",
          submittedAt: "2026-04-15 16:48",
          answers: [
            {
              questionIndex: 0,
              prompt: "今回のお問い合わせ種別を選んでください",
              answer: "資料ダウンロードのみ",
            },
          ],
          summary:
            "Q1. 今回のお問い合わせ種別を選んでください → 資料ダウンロードのみ（条件分岐で完了）",
        },
        {
          id: "RES-704",
          formId: "TLY-102",
          formName: "中途採用（エンジニア・営業）カジュアル面談応募",
          respondent: "伊藤 拓也（候補者）",
          submittedAt: "2026-04-16 09:42",
          answers: [
            {
              questionIndex: 0,
              prompt: "応募・面談を希望する職種を選んでください",
              answer: "Webエンジニア",
            },
            {
              questionIndex: 1,
              prompt: "実務経験が最も長い技術領域を教えてください",
              answer: "TypeScript / React",
            },
            {
              questionIndex: 2,
              prompt: "これまでの法人顧客折衝・提案経験年数は？",
              answer: "1〜3年",
            },
            {
              questionIndex: 3,
              prompt: "カジュアル面談で特に聞いてみたいテーマがあればご記入ください",
              answer: "開発チームの体制とコードレビュー文化について伺いたいです。",
            },
          ],
          summary: [
            "Q1. 応募・面談を希望する職種を選んでください → Webエンジニア",
            "Q2. 実務経験が最も長い技術領域を教えてください → TypeScript / React",
            "Q3. これまでの法人顧客折衝・提案経験年数は？ → 1〜3年",
            "Q4. カジュアル面談で特に聞いてみたいテーマがあればご記入ください → 開発チームの体制とコードレビュー文化について伺いたいです。",
          ].join("\n"),
        },
        {
          id: "RES-705",
          formId: "TLY-102",
          formName: "中途採用（エンジニア・営業）カジュアル面談応募",
          respondent: "森田 結衣（候補者）",
          submittedAt: "2026-04-15 19:20",
          answers: [
            {
              questionIndex: 0,
              prompt: "応募・面談を希望する職種を選んでください",
              answer: "法人セールス",
            },
            {
              questionIndex: 2,
              prompt: "これまでの法人顧客折衝・提案経験年数は？",
              answer: "3〜5年",
            },
            {
              questionIndex: 3,
              prompt: "カジュアル面談で特に聞いてみたいテーマがあればご記入ください",
              answer: "エンタープライズ向け提案の進め方を聞きたいです。",
            },
          ],
          summary: [
            "Q1. 応募・面談を希望する職種を選んでください → 法人セールス（Q3へ分岐）",
            "Q3. これまでの法人顧客折衝・提案経験年数は？ → 3〜5年",
            "Q4. カジュアル面談で特に聞いてみたいテーマがあればご記入ください → エンタープライズ向け提案の進め方を聞きたいです。",
          ].join("\n"),
        },
        {
          id: "RES-706",
          formId: "TLY-103",
          formName: "情シス宛て：SaaSアカウント発行・PC貸与申請",
          respondent: "営業第一部・藤本 健太",
          submittedAt: "2026-04-15 13:15",
          answers: [
            {
              questionIndex: 0,
              prompt: "申請する内容を選んでください",
              answer: "SaaSアカウント追加",
            },
            {
              questionIndex: 1,
              prompt: "発行を希望するSaaSを選んでください",
              answer: "Salesforce",
            },
            {
              questionIndex: 3,
              prompt: "対象者の氏名・部署・希望対応日をご記入ください",
              answer: "5/1入社の中途社員（営業第一部・吉田）分を4/28までに発行希望。",
            },
          ],
          summary: [
            "Q1. 申請する内容を選んでください → SaaSアカウント追加",
            "Q2. 発行を希望するSaaSを選んでください → Salesforce",
            "Q4. 対象者の氏名・部署・希望対応日をご記入ください → 5/1入社の中途社員（営業第一部・吉田）分を4/28までに発行希望。",
          ].join("\n"),
        },
        {
          id: "RES-707",
          formId: "TLY-104",
          formName: "展示会ブース来場者アンケート＆個別デモ予約",
          respondent: "北陸食品システム株式会社 DX推進室",
          submittedAt: "2026-04-14 16:05",
          answers: [
            {
              questionIndex: 0,
              prompt: "本日のブースで最も関心を持たれたテーマは？",
              answer: "SaaSコスト削減事例",
            },
            {
              questionIndex: 1,
              prompt: "30分のオンライン個別デモをご希望されますか？",
              answer: "はい（日程調整を希望）",
            },
            {
              questionIndex: 2,
              prompt: "個別デモでご希望の時間帯を教えてください",
              answer: "平日午後（13:00〜17:00）",
            },
            {
              questionIndex: 3,
              prompt: "現在お困りの業務課題があればお聞かせください",
              answer: "アンケートSaaSの月額固定費を見直したい。",
            },
          ],
          summary: [
            "Q1. 本日のブースで最も関心を持たれたテーマは？ → SaaSコスト削減事例",
            "Q2. 30分のオンライン個別デモをご希望されますか？ → はい（日程調整を希望）",
            "Q3. 個別デモでご希望の時間帯を教えてください → 平日午後（13:00〜17:00）",
            "Q4. 現在お困りの業務課題があればお聞かせください → アンケートSaaSの月額固定費を見直したい。",
          ].join("\n"),
        },
        {
          id: "RES-708",
          formId: "TLY-106",
          formName: "2026年Q1 顧客満足度（NPS）＆改善要望サーベイ",
          respondent: "株式会社さくらケア 運営本部",
          submittedAt: "2026-04-01 10:55",
          answers: [
            {
              questionIndex: 0,
              prompt: "当社サービスを同僚や知人に薦めたいと思いますか？",
              answer: "強く薦めたい（9〜10点）",
            },
            {
              questionIndex: 1,
              prompt: "特に評価いただいているポイントを教えてください",
              answer: "コストパフォーマンス",
            },
            {
              questionIndex: 3,
              prompt: "追加のご要望やコメントがあれば自由にご記入ください",
              answer: "社内アンケートを自前化できて年間20万円以上削減できました。",
            },
          ],
          summary: [
            "Q1. 当社サービスを同僚や知人に薦めたいと思いますか？ → 強く薦めたい（9〜10点）",
            "Q2. 特に評価いただいているポイントを教えてください → コストパフォーマンス",
            "Q4. 追加のご要望やコメントがあれば自由にご記入ください → 社内アンケートを自前化できて年間20万円以上削減できました。",
          ].join("\n"),
        },
      ],
    }
  }

  let state = loadFromLocalStorage()
  let activeTab = "list"
  let filters = {
    keyword: "",
    category: "",
    status: "",
    responseFormId: "",
    summaryFormId: state.forms[0] ? state.forms[0].id : "",
  }

  let runner = {
    activeFormId: null,
    mode: "welcome", // "welcome" | "question" | "done"
    currentIndex: 0,
    history: [], // array of { questionIndex, prompt, answer, jumpNote }
    respondentName: "",
  }

  let fsDirHandle = null
  let fsStatus = "local" // "local" | "connected" | "reconnect"
  let toastTimer = null

  const $ = (id) => document.getElementById(id)

  function nowFormatted() {
    const d = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  // Parse question syntax:
  // "質問文|選択肢A->Q3,選択肢B->完了,選択肢C"
  // Returns [{ prompt, choices: [{ label, targetType: "next"|"question"|"end", targetIndex: number|null }] }]
  function parseQuestions(text) {
    const lines = String(text || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)

    return lines.map((line) => {
      const pipeIdx = line.indexOf("|")
      if (pipeIdx === -1) {
        return { prompt: line, choices: [] }
      }
      const prompt = line.slice(0, pipeIdx).trim()
      const rawChoices = line.slice(pipeIdx + 1).trim()
      const choices = rawChoices
        ? rawChoices
            .split(/[,、]/)
            .map((raw) => raw.trim())
            .filter(Boolean)
            .map((token) => {
              const arrowMatch = token.match(/^(.*?)\s*(?:->|→)\s*(.+)$/)
              if (!arrowMatch) {
                return { label: token, targetType: "next", targetIndex: null }
              }
              const label = arrowMatch[1].trim() || token
              const dest = arrowMatch[2].trim()
              if (/^(完了|終了|end|finish)$/i.test(dest)) {
                return { label, targetType: "end", targetIndex: null }
              }
              const qMatch = dest.match(/^Q?(\d+)$/i)
              if (qMatch) {
                const idx = Math.max(0, Number(qMatch[1]) - 1)
                return { label, targetType: "question", targetIndex: idx }
              }
              return { label, targetType: "next", targetIndex: null }
            })
        : []
      return { prompt: prompt || "質問", choices }
    })
  }

  function countBranchRules(questions) {
    return questions.reduce(
      (sum, q) => sum + q.choices.filter((c) => c.targetType !== "next").length,
      0,
    )
  }

  function generateId(prefix) {
    const rand = Math.floor(100 + Math.random() * 900)
    const tail = String(Date.now()).slice(-3)
    return `${prefix}-${rand}${tail}`
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") {
      return createSeedState()
    }
    const forms = Array.isArray(raw.forms)
      ? raw.forms.map((f) => ({
          id: String(f.id || generateId("TLY")),
          name: String(f.name || "無題のフォーム"),
          category: CATEGORY_OPTIONS.includes(f.category) ? f.category : "問い合わせ・見積",
          status: STATUS_OPTIONS.includes(f.status) ? f.status : "下書き",
          owner: String(f.owner || "未設定"),
          welcomeHeading: String(f.welcomeHeading || ""),
          questionsText: String(f.questionsText || ""),
          completionMessage: String(f.completionMessage || ""),
          updatedAt: String(f.updatedAt || nowFormatted()),
        }))
      : []
    const templates = Array.isArray(raw.templates)
      ? raw.templates.map((t) => ({
          id: String(t.id || generateId("TPL")),
          name: String(t.name || "無題テンプレート"),
          useCase: String(t.useCase || "汎用"),
          questionsText: String(t.questionsText || ""),
        }))
      : []
    const responses = Array.isArray(raw.responses)
      ? raw.responses.map((r) => ({
          id: String(r.id || generateId("RES")),
          formId: String(r.formId || ""),
          formName: String(r.formName || "不明なフォーム"),
          respondent: String(r.respondent || "テスト回答者"),
          submittedAt: String(r.submittedAt || nowFormatted()),
          answers: Array.isArray(r.answers) ? r.answers : [],
          summary: String(r.summary || ""),
        }))
      : []
    return { forms, templates, responses }
  }

  function loadFromLocalStorage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) {
        const seed = createSeedState()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
        return seed
      }
      return normalizeState(JSON.parse(saved))
    } catch {
      return createSeedState()
    }
  }

  async function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors
    }

    if (fsDirHandle && fsStatus === "connected") {
      try {
        const fileHandle = await fsDirHandle.getFileHandle(FS_DATA_FILENAME, { create: true })
        const writable = await fileHandle.createWritable()
        await writable.write(JSON.stringify(state, null, 2))
        await writable.close()
      } catch {
        fsStatus = "reconnect"
        updateStorageBar()
      }
    }
  }

  function showToast(message) {
    const el = $("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  // IndexedDB helpers for File System Access API
  function openFsDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB not supported"))
        return
      }
      const req = indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(FS_STORE_NAME)) {
          db.createObjectStore(FS_STORE_NAME)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveStoredHandle(handle) {
    try {
      const db = await openFsDb()
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
    } catch {
      // Ignore
    }
  }

  async function loadStoredHandle() {
    try {
      const db = await openFsDb()
      return await new Promise((resolve) => {
        const tx = db.transaction(FS_STORE_NAME, "readonly")
        const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => resolve(null)
      })
    } catch {
      return null
    }
  }

  async function clearStoredHandle() {
    try {
      const db = await openFsDb()
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
    } catch {
      // Ignore
    }
  }

  function isFsApiSupported() {
    return typeof window.showDirectoryPicker === "function"
  }

  async function initFolderStorage() {
    if (!isFsApiSupported()) {
      fsStatus = "local"
      updateStorageBar()
      return
    }
    const stored = await loadStoredHandle()
    if (!stored) {
      fsStatus = "local"
      updateStorageBar()
      return
    }
    fsDirHandle = stored
    try {
      const perm = await fsDirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsStatus = "connected"
        await syncFromFolderOrWrite()
      } else {
        fsStatus = "reconnect"
      }
    } catch {
      fsStatus = "reconnect"
    }
    updateStorageBar()
  }

  async function syncFromFolderOrWrite() {
    if (!fsDirHandle) return
    try {
      const fileHandle = await fsDirHandle.getFileHandle(FS_DATA_FILENAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      if (text.trim()) {
        state = normalizeState(JSON.parse(text))
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        renderAll()
        return
      }
    } catch {
      // File does not exist yet
    }
    await persistState()
  }

  async function connectFolder() {
    if (!isFsApiSupported()) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存を利用中）")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      fsDirHandle = handle
      fsStatus = "connected"
      await saveStoredHandle(handle)
      await syncFromFolderOrWrite()
      updateStorageBar()
      showToast(`フォルダ「${handle.name}」へ自動保存を接続しました`)
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ接続に失敗しました。ブラウザ内保存を継続します。")
      }
    }
  }

  async function reconnectFolder() {
    if (!fsDirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await fsDirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsStatus = "connected"
        await syncFromFolderOrWrite()
        updateStorageBar()
        showToast(`フォルダ「${fsDirHandle.name}」へ再接続しました`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選択し直してください")
    }
  }

  async function disconnectFolder() {
    fsDirHandle = null
    fsStatus = "local"
    await clearStoredHandle()
    updateStorageBar()
    showToast("フォルダ接続を解除しました（ブラウザ内保存に切替）")
  }

  function updateStorageBar() {
    const bar = $("storageBar")
    const text = $("storageStatusText")
    const btnBarConnect = $("btnBarConnectFolder")
    const btnBarReconnect = $("btnBarReconnectFolder")
    const btnBarDisconnect = $("btnBarDisconnectFolder")
    const btnConnect = $("btnConnectFolder")
    const btnReconnect = $("btnReconnectFolder")
    const btnDisconnect = $("btnDisconnectFolder")
    const dataDesc = $("dataFolderDescription")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!isFsApiSupported()) {
      text.textContent =
        "保存先：ブラウザ内（localStorage）に自動保存中（フォルダ保存非対応ブラウザ）"
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnBarDisconnect.classList.add("hidden")
      btnConnect.disabled = true
      btnReconnect.classList.add("hidden")
      btnDisconnect.classList.add("hidden")
      if (dataDesc) {
        dataDesc.textContent =
          "お使いのブラウザはFile System Access APIに非対応のため、ブラウザ内（localStorage）に自動保存されています。JSONバックアップも併用できます。"
      }
      return
    }

    if (fsStatus === "connected" && fsDirHandle) {
      bar.classList.add("is-connected")
      text.textContent = `保存先：ローカルフォルダ「${fsDirHandle.name} / ${FS_DATA_FILENAME}」に自動保存中`
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnBarDisconnect.classList.remove("hidden")
      btnConnect.classList.remove("hidden")
      btnReconnect.classList.add("hidden")
      btnDisconnect.classList.remove("hidden")
    } else if (fsStatus === "reconnect" && fsDirHandle) {
      bar.classList.add("is-reconnect")
      text.textContent = `保存先：フォルダ「${fsDirHandle.name}」への再接続が必要です（現在はブラウザ内に一時保存中）`
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.remove("hidden")
      btnBarDisconnect.classList.remove("hidden")
      btnConnect.classList.remove("hidden")
      btnReconnect.classList.remove("hidden")
      btnDisconnect.classList.remove("hidden")
    } else {
      text.textContent = "保存先：ブラウザ内（localStorage）に自動保存中"
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.add("hidden")
      btnBarDisconnect.classList.add("hidden")
      btnConnect.classList.remove("hidden")
      btnReconnect.classList.add("hidden")
      btnDisconnect.classList.add("hidden")
    }
  }

  // Tab navigation
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", String(isActive))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // KPI rendering
  function renderKpis() {
    const totalForms = state.forms.length
    const totalResponses = state.responses.length
    const publishedForms = state.forms.filter((f) => f.status === "公開中").length
    const totalBranches = state.forms.reduce(
      (sum, f) => sum + countBranchRules(parseQuestions(f.questionsText)),
      0,
    )

    $("kpiTotalForms").textContent = `${totalForms}件`
    $("kpiTotalResponses").textContent = `${totalResponses}件`
    $("kpiPublishedForms").textContent = `${publishedForms}件`
    $("kpiTotalBranches").textContent = `${totalBranches}件`
  }

  function getResponseCountForForm(formId) {
    return state.responses.filter((r) => r.formId === formId).length
  }

  function getStatusBadgeClass(status) {
    if (status === "公開中") return "badge-published"
    if (status === "下書き") return "badge-draft"
    return "badge-closed"
  }

  function getCardStatusClass(status) {
    if (status === "下書き") return "status-draft"
    if (status === "受付終了") return "status-closed"
    return ""
  }

  // Tab 1: Form list rendering
  function renderFormList() {
    const container = $("formListContainer")
    const keyword = filters.keyword.trim().toLowerCase()
    const filtered = state.forms.filter((form) => {
      if (filters.category && form.category !== filters.category) return false
      if (filters.status && form.status !== filters.status) return false
      if (keyword) {
        const hay =
          `${form.name} ${form.owner} ${form.welcomeHeading} ${form.questionsText}`.toLowerCase()
        if (!hay.includes(keyword)) return false
      }
      return true
    })

    if (state.forms.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録されているフォームは 0 件です。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" data-action="empty-create">
              新規フォームを作成
            </button>
            <button type="button" class="btn btn-warning btn-sm" data-action="empty-reseed">
              サンプルデータを再投入
            </button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>検索・絞り込み条件に一致するフォームがありません。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-action="empty-clear-filters">
              絞り込みをクリア
            </button>
          </div>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map((form) => {
        const questions = parseQuestions(form.questionsText)
        const branchCount = countBranchRules(questions)
        const respCount = getResponseCountForForm(form.id)
        const previewQuestions = questions
          .slice(0, 2)
          .map((q, i) => `Q${i + 1}. ${q.prompt}`)
          .join(" ／ ")
        const moreLabel = questions.length > 2 ? ` ほか${questions.length - 2}問` : ""
        const isRunning = runner.activeFormId === form.id

        return `
          <article class="record-card ${getCardStatusClass(form.status)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(form.id)} ・ 担当：${escapeHtml(form.owner)} ・ 更新：${escapeHtml(form.updatedAt)}</div>
                <h3 class="record-title">${escapeHtml(form.name)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge badge-category">${escapeHtml(form.category)}</span>
                <span class="badge badge-branch">分岐 ${branchCount}件</span>
                <span class="badge ${getStatusBadgeClass(form.status)}">${escapeHtml(form.status)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">設問数</span>
                <span class="meta-value">${questions.length}問</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">回答数</span>
                <span class="meta-value">${respCount}件</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">条件分岐ルール</span>
                <span class="meta-value">${branchCount > 0 ? `${branchCount}箇所あり` : "順次進行"}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">冒頭案内</span>
                <span class="meta-value">${escapeHtml(form.welcomeHeading || "未設定")}</span>
              </div>
            </div>

            <div class="record-memo">
              ${escapeHtml(previewQuestions || "質問が未登録です")}${escapeHtml(moreLabel)}
            </div>

            <div class="record-footer">
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  data-action="preview-form"
                  data-id="${escapeHtml(form.id)}"
                >
                  ${isRunning ? "▶ 分岐体験を表示中" : "▶ 条件分岐をテスト体験"}
                </button>
                <button
                  type="button"
                  class="btn btn-sm"
                  data-action="view-summary"
                  data-id="${escapeHtml(form.id)}"
                >
                  集計を見る
                </button>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-form"
                  data-id="${escapeHtml(form.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-form"
                  data-id="${escapeHtml(form.id)}"
                >
                  削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  // Conditional logic runner
  function openRunner(formId) {
    const form = state.forms.find((f) => f.id === formId)
    if (!form) return
    runner = {
      activeFormId: form.id,
      mode: "welcome",
      currentIndex: 0,
      history: [],
      respondentName: "",
    }
    renderRunner()
    renderFormList()
    const card = $("previewRunnerCard")
    if (card) {
      card.scrollIntoView({ behavior: "smooth", block: "nearest" })
    }
  }

  function closeRunner() {
    runner = {
      activeFormId: null,
      mode: "welcome",
      currentIndex: 0,
      history: [],
      respondentName: "",
    }
    renderRunner()
    renderFormList()
  }

  function renderRunner() {
    const card = $("previewRunnerCard")
    const stage = $("runnerStage")
    const trace = $("runnerBranchTrace")
    if (!runner.activeFormId) {
      card.classList.add("hidden")
      stage.innerHTML = ""
      return
    }

    const form = state.forms.find((f) => f.id === runner.activeFormId)
    if (!form) {
      closeRunner()
      return
    }

    const questions = parseQuestions(form.questionsText)
    const total = questions.length
    card.classList.remove("hidden")
    $("runnerFormTitle").textContent = form.name

    if (total === 0) {
      $("runnerStepLabel").textContent = "設問なし"
      $("runnerPercentLabel").textContent = "0%"
      $("runnerProgressFill").style.width = "0%"
      trace.classList.add("hidden")
      stage.innerHTML = `
        <p class="runner-desc">このフォームには質問が登録されていません。「編集」から質問を追加してください。</p>
      `
      return
    }

    if (runner.mode === "welcome") {
      const branchCount = countBranchRules(questions)
      $("runnerStepLabel").textContent = `全 ${total} 問（分岐 ${branchCount}件）・ 開始前`
      $("runnerPercentLabel").textContent = "0%"
      $("runnerProgressFill").style.width = "0%"
      trace.classList.add("hidden")
      stage.innerHTML = `
        <div class="runner-kicker">${escapeHtml(form.category)}（条件分岐プレビュー）</div>
        <h3 class="runner-heading">${escapeHtml(form.welcomeHeading || form.name)}</h3>
        <p class="runner-desc">選択肢に「→ Q3」「→ 完了」などの分岐ルールが設定されている場合、選んだ回答に応じて不要な設問をスキップして進みます。</p>
        <div class="field-group" style="margin-bottom: 14px;">
          <label class="field-label" for="runnerRespondentInput">テスト回答者名・企業名（任意）</label>
          <input
            type="text"
            id="runnerRespondentInput"
            value="${escapeHtml(runner.respondentName)}"
            placeholder="例：株式会社サンプル 営業部"
          />
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" data-runner-action="start">
            回答をはじめる →
          </button>
        </div>
      `
      return
    }

    if (runner.mode === "question") {
      const qIdx = runner.currentIndex
      const question = questions[qIdx]
      const pct = Math.min(95, Math.round((qIdx / total) * 100))
      $("runnerStepLabel").textContent = `Q${qIdx + 1} / 全 ${total} 問`
      $("runnerPercentLabel").textContent = `${pct}%`
      $("runnerProgressFill").style.width = `${pct}%`

      const lastStep = runner.history[runner.history.length - 1]
      if (lastStep && lastStep.jumpNote) {
        trace.textContent = `分岐ルート：${lastStep.jumpNote}`
        trace.classList.remove("hidden")
      } else {
        trace.classList.add("hidden")
      }

      const isLast = qIdx >= total - 1
      let inputHtml = ""
      if (question.choices.length > 0) {
        const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
        inputHtml = `
          <div class="runner-choices">
            ${question.choices
              .map((choice, idx) => {
                const key = letters[idx] || String(idx + 1)
                let jumpBadge = ""
                if (choice.targetType === "end") {
                  jumpBadge = `<span class="choice-jump-pill">→ 完了へ</span>`
                } else if (
                  choice.targetType === "question" &&
                  choice.targetIndex !== null &&
                  choice.targetIndex < total
                ) {
                  jumpBadge = `<span class="choice-jump-pill">→ Q${choice.targetIndex + 1}へ</span>`
                }
                return `
                  <button
                    type="button"
                    class="choice-btn"
                    data-runner-action="select-choice"
                    data-choice-idx="${idx}"
                  >
                    <span class="choice-main">
                      <span class="choice-key">${escapeHtml(key)}</span>
                      <span>${escapeHtml(choice.label)}</span>
                    </span>
                    ${jumpBadge}
                  </button>
                `
              })
              .join("")}
          </div>
        `
      } else {
        inputHtml = `
          <div class="field-group">
            <label class="field-label" for="runnerFreeText">自由記述（任意）</label>
            <textarea
              id="runnerFreeText"
              rows="3"
              placeholder="回答を入力してください..."
            ></textarea>
          </div>
        `
      }

      stage.innerHTML = `
        <div class="runner-kicker">質問 Q${qIdx + 1}</div>
        <h3 class="runner-heading">${escapeHtml(question.prompt)}</h3>
        ${inputHtml}
        <div class="runner-nav">
          <button type="button" class="btn btn-sm" data-runner-action="prev">← 1つ戻る</button>
          ${
            question.choices.length === 0
              ? `<button type="button" class="btn btn-primary" data-runner-action="next-text">
                   ${isLast ? "回答を送信する" : "次へ →"}
                 </button>`
              : `<span class="field-hint">選択肢をクリックすると自動で次の分岐先へ進みます</span>`
          }
        </div>
      `
      return
    }

    // Done screen
    $("runnerStepLabel").textContent = `完了（通過設問 ${runner.history.length} 問）`
    $("runnerPercentLabel").textContent = "100%"
    $("runnerProgressFill").style.width = "100%"

    const lastStep = runner.history[runner.history.length - 1]
    if (lastStep && lastStep.jumpNote) {
      trace.textContent = `分岐ルート：${lastStep.jumpNote}`
      trace.classList.remove("hidden")
    } else {
      trace.classList.add("hidden")
    }

    const summaryItems = runner.history
      .map(
        (item) => `
          <li>
            <span class="runner-summary-q">Q${item.questionIndex + 1}. ${escapeHtml(item.prompt)}</span>
            <span class="runner-summary-a">${escapeHtml(item.answer || "（未入力）")}</span>
          </li>
        `,
      )
      .join("")

    stage.innerHTML = `
      <div class="runner-kicker">テスト回答を保存し、集計ボードに反映しました</div>
      <h3 class="runner-heading">${escapeHtml(form.completionMessage || "ご回答ありがとうございました！")}</h3>
      <ul class="runner-summary-list">${summaryItems}</ul>
      <div class="btn-row">
        <button type="button" class="btn btn-primary btn-sm" data-runner-action="restart">
          別の選択肢で再体験する
        </button>
        <button type="button" class="btn btn-secondary btn-sm" data-runner-action="goto-analytics">
          回答一覧・集計を見る
        </button>
        <button type="button" class="btn btn-sm" data-runner-action="close">
          閉じる
        </button>
      </div>
    `
  }

  function submitRunnerResponse(form) {
    const summaryLines = runner.history.map((item) => {
      const note = item.jumpNote ? `（${item.jumpNote}）` : ""
      return `Q${item.questionIndex + 1}. ${item.prompt} → ${item.answer || "（未入力）"}${note}`
    })
    const newResponse = {
      id: generateId("RES"),
      formId: form.id,
      formName: form.name,
      respondent: runner.respondentName.trim() || "テスト回答者（体験ランナー）",
      submittedAt: nowFormatted(),
      answers: runner.history.map((h) => ({
        questionIndex: h.questionIndex,
        prompt: h.prompt,
        answer: h.answer || "（未入力）",
      })),
      summary: summaryLines.join("\n"),
    }
    state.responses.unshift(newResponse)
    filters.summaryFormId = form.id
    persistState()
    renderKpis()
    renderFormList()
    renderSummaryBoard()
    renderResponses()
    showToast(`「${form.name}」のテスト回答を保存・集計に反映しました`)
  }

  // Tab 2: Form editor
  function updateQuestionCountHint() {
    const questions = parseQuestions($("inputQuestions").value)
    const branchCount = countBranchRules(questions)
    $("questionCountHint").textContent =
      `「|」の後ろに選択肢をカンマ区切りで記入します。「選択肢->Q3」や「選択肢->完了」で条件分岐できます（現在 ${questions.length} 問・分岐 ${branchCount} 件）。`
  }

  function renderTemplateApplyDropdown() {
    const select = $("selectTemplateApply")
    const current = select.value
    select.innerHTML =
      `<option value="">質問テンプレから読み込み...</option>` +
      state.templates
        .map(
          (t) =>
            `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}（${parseQuestions(t.questionsText).length}問）</option>`,
        )
        .join("")
    if (state.templates.some((t) => t.id === current)) {
      select.value = current
    }
  }

  function resetFormEditor() {
    $("editingFormId").value = ""
    $("tallyForm").reset()
    $("formEditorHeading").textContent = "新規フォーム作成"
    $("btnSaveForm").textContent = "フォームを保存する"
    $("formEditBanner").classList.add("hidden")
    updateQuestionCountHint()
  }

  function startEditForm(formId) {
    const form = state.forms.find((f) => f.id === formId)
    if (!form) return
    $("editingFormId").value = form.id
    $("inputFormName").value = form.name
    $("inputFormCategory").value = form.category
    $("inputFormStatus").value = form.status
    $("inputFormOwner").value = form.owner
    $("inputWelcomeHeading").value = form.welcomeHeading
    $("inputQuestions").value = form.questionsText
    $("inputCompletionMessage").value = form.completionMessage
    $("formEditorHeading").textContent = "フォームを編集"
    $("btnSaveForm").textContent = "変更を保存する"
    $("formEditBannerText").textContent = `編集中：${form.name}（${form.id}）`
    $("formEditBanner").classList.remove("hidden")
    updateQuestionCountHint()
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Tab 3: Summary Board
  function renderSummaryBoard() {
    const select = $("selectSummaryForm")
    const container = $("summaryBoardContainer")

    if (state.forms.length === 0) {
      select.innerHTML = `<option value="">フォームがありません</option>`
      container.innerHTML = `<div class="empty-state"><p>集計対象のフォームがありません。</p></div>`
      return
    }

    if (!filters.summaryFormId || !state.forms.some((f) => f.id === filters.summaryFormId)) {
      filters.summaryFormId = state.forms[0].id
    }

    select.innerHTML = state.forms
      .map(
        (f) =>
          `<option value="${escapeHtml(f.id)}">${escapeHtml(f.name)}（回答 ${getResponseCountForForm(f.id)}件）</option>`,
      )
      .join("")
    select.value = filters.summaryFormId

    const form = state.forms.find((f) => f.id === filters.summaryFormId)
    const questions = parseQuestions(form.questionsText)
    const targetResponses = state.responses.filter((r) => r.formId === form.id)

    if (targetResponses.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>「${escapeHtml(form.name)}」の回答はまだ 0 件です。フォーム一覧から「条件分岐をテスト体験」で回答を送ると集計が表示されます。</p>
        </div>
      `
      return
    }

    const choiceQuestions = questions
      .map((q, idx) => ({ ...q, idx }))
      .filter((q) => q.choices.length > 0)

    if (choiceQuestions.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>このフォームには選択式の設問がありません（回答件数：${targetResponses.length}件）。</p>
        </div>
      `
      return
    }

    container.innerHTML = `
      <div class="summary-grid">
        ${choiceQuestions
          .map((q) => {
            const counts = new Map()
            q.choices.forEach((c) => counts.set(c.label, 0))
            let answeredTotal = 0

            targetResponses.forEach((res) => {
              const found = (res.answers || []).find((a) => a.questionIndex === q.idx)
              if (found && found.answer) {
                answeredTotal += 1
                counts.set(found.answer, (counts.get(found.answer) || 0) + 1)
              }
            })

            const barsHtml = Array.from(counts.entries())
              .map(([label, cnt]) => {
                const pct = answeredTotal > 0 ? Math.round((cnt / answeredTotal) * 100) : 0
                return `
                  <div class="summary-bar-row">
                    <div class="summary-bar-meta">
                      <span>${escapeHtml(label)}</span>
                      <strong>${cnt}件（${pct}%）</strong>
                    </div>
                    <div class="summary-bar-track">
                      <div class="summary-bar-fill" style="width: ${pct}%"></div>
                    </div>
                  </div>
                `
              })
              .join("")

            return `
              <div class="summary-question-card">
                <h3 class="summary-question-title">Q${q.idx + 1}. ${escapeHtml(q.prompt)}（回答 ${answeredTotal}件）</h3>
                <div class="summary-bar-list">${barsHtml}</div>
              </div>
            `
          })
          .join("")}
      </div>
    `
  }

  // Tab 3: Templates CRUD
  function renderTemplates() {
    const container = $("templateListContainer")
    $("templateCountBadge").textContent = `${state.templates.length}件`
    renderTemplateApplyDropdown()

    if (state.templates.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>テンプレートはまだありません。下のフォームから追加できます。</p>
        </div>
      `
      return
    }

    container.innerHTML = state.templates
      .map((tpl) => {
        const questions = parseQuestions(tpl.questionsText)
        const branchCount = countBranchRules(questions)
        return `
          <div class="master-item">
            <div class="master-item-top">
              <div>
                <div class="master-name">${escapeHtml(tpl.name)}</div>
                <div class="master-desc">用途：${escapeHtml(tpl.useCase)} ・ ${questions.length}問 ・ 分岐 ${branchCount}件</div>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-template"
                  data-id="${escapeHtml(tpl.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-template"
                  data-id="${escapeHtml(tpl.id)}"
                >
                  削除
                </button>
              </div>
            </div>
            <div class="master-preview">${escapeHtml(tpl.questionsText)}</div>
          </div>
        `
      })
      .join("")
  }

  function resetTemplateEditor() {
    $("editingTemplateId").value = ""
    $("templateForm").reset()
    $("templateEditBanner").classList.add("hidden")
    $("btnSaveTemplate").textContent = "テンプレートを追加"
  }

  function startEditTemplate(templateId) {
    const tpl = state.templates.find((t) => t.id === templateId)
    if (!tpl) return
    $("editingTemplateId").value = tpl.id
    $("inputTemplateName").value = tpl.name
    $("inputTemplateUseCase").value = tpl.useCase
    $("inputTemplateQuestions").value = tpl.questionsText
    $("templateEditBannerText").textContent = `編集中：${tpl.name}`
    $("templateEditBanner").classList.remove("hidden")
    $("btnSaveTemplate").textContent = "テンプレートを更新"
    $("inputTemplateName").focus()
  }

  // Tab 3: Responses list & edit/delete
  function renderResponseFormFilter() {
    const select = $("filterResponseForm")
    const prev = filters.responseFormId
    const options = state.forms
      .map((f) => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.name)}</option>`)
      .join("")
    select.innerHTML = `<option value="">すべてのフォームの回答</option>${options}`
    if (prev && state.forms.some((f) => f.id === prev)) {
      select.value = prev
    } else {
      filters.responseFormId = ""
      select.value = ""
    }
  }

  function renderResponses() {
    renderResponseFormFilter()
    const container = $("responseListContainer")
    const filtered = state.responses.filter((r) => {
      if (filters.responseFormId && r.formId !== filters.responseFormId) return false
      return true
    })
    $("responseCountBadge").textContent = `${filtered.length}件`

    if (state.responses.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>回答ログはまだ 0 件です。フォーム一覧から「条件分岐をテスト体験」で回答を送信するとここに記録されます。</p>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>選択中のフォームに対する回答ログはありません。</p>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map(
        (res) => `
          <div class="master-item">
            <div class="master-item-top">
              <div>
                <div class="master-name">${escapeHtml(res.respondent)}</div>
                <div class="master-desc">${escapeHtml(res.formName)} ・ ${escapeHtml(res.submittedAt)} ・ ID：${escapeHtml(res.id)}</div>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-response"
                  data-id="${escapeHtml(res.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-response"
                  data-id="${escapeHtml(res.id)}"
                >
                  削除
                </button>
              </div>
            </div>
            <div class="master-preview">${escapeHtml(res.summary)}</div>
          </div>
        `,
      )
      .join("")
  }

  function resetResponseEditor() {
    $("editingResponseId").value = ""
    $("responseEditForm").reset()
    $("responseEditForm").classList.add("hidden")
  }

  function startEditResponse(responseId) {
    const res = state.responses.find((r) => r.id === responseId)
    if (!res) return
    $("editingResponseId").value = res.id
    $("inputResponseDate").value = res.submittedAt
    $("inputResponseRespondent").value = res.respondent
    $("inputResponseFormName").value = res.formName
    $("inputResponseSummary").value = res.summary
    $("responseEditBannerText").textContent = `編集中：${res.id}（${res.respondent}）`
    $("responseEditForm").classList.remove("hidden")
    $("inputResponseDate").focus()
  }

  // CSV & JSON export/import
  function csvCell(val) {
    const str = String(val ?? "")
    return `"${str.replace(/"/g, '""')}"`
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  function dateStamp() {
    const d = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
  }

  function exportFormsCsv() {
    const headers = [
      "フォームID",
      "フォーム名",
      "用途カテゴリ",
      "ステータス",
      "担当部署・作成者",
      "設問数",
      "分岐ルール数",
      "回答数",
      "冒頭案内文",
      "質問・条件分岐リスト",
      "完了メッセージ",
      "更新日時",
    ]
    const rows = state.forms.map((f) => {
      const qs = parseQuestions(f.questionsText)
      return [
        f.id,
        f.name,
        f.category,
        f.status,
        f.owner,
        qs.length,
        countBranchRules(qs),
        getResponseCountForForm(f.id),
        f.welcomeHeading,
        f.questionsText.replace(/\r?\n/g, " / "),
        f.completionMessage,
        f.updatedAt,
      ]
    })
    const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n")
    downloadBlob(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      `tally-daitai-forms-${dateStamp()}.csv`,
    )
    showToast("フォーム一覧CSV（UTF-8 BOM付き）を出力しました")
  }

  function exportResponsesCsv() {
    const headers = ["回答ID", "回答日時", "回答者・企業名", "フォームID", "フォーム名", "回答内容"]
    const rows = state.responses.map((r) => [
      r.id,
      r.submittedAt,
      r.respondent,
      r.formId,
      r.formName,
      r.summary.replace(/\r?\n/g, " / "),
    ])
    const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n")
    downloadBlob(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      `tally-daitai-responses-${dateStamp()}.csv`,
    )
    showToast("回答一覧CSV（UTF-8 BOM付き）を出力しました")
  }

  function exportJsonBackup() {
    const json = JSON.stringify(state, null, 2)
    downloadBlob(
      new Blob([json], { type: "application/json;charset=utf-8;" }),
      `tally-daitai-backup-${dateStamp()}.json`,
    )
    showToast("JSONバックアップを保存しました")
  }

  function handleJsonImport(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (
          !parsed ||
          typeof parsed !== "object" ||
          (!Array.isArray(parsed.forms) &&
            !Array.isArray(parsed.templates) &&
            !Array.isArray(parsed.responses))
        ) {
          showToast("有効なバックアップJSON形式ではありません")
          return
        }
        const ok = window.confirm(
          "現在のデータを上書きして、選択したJSONファイルから復元しますか？",
        )
        if (!ok) return
        state = normalizeState(parsed)
        filters.summaryFormId = state.forms[0] ? state.forms[0].id : ""
        closeRunner()
        resetFormEditor()
        resetTemplateEditor()
        resetResponseEditor()
        persistState()
        renderAll()
        showToast("JSONバックアップからデータを復元しました")
      } catch {
        showToast("JSONファイルの読み込みに失敗しました")
      }
    }
    reader.readAsText(file)
  }

  function syncStatusChips() {
    document.querySelectorAll("#statusChips [data-status-chip]").forEach((btn) => {
      btn.classList.toggle("active", (btn.dataset.statusChip || "") === filters.status)
    })
  }

  function clearAllFilters() {
    filters.keyword = ""
    filters.category = ""
    filters.status = ""
    $("searchKeyword").value = ""
    $("filterCategory").value = ""
    $("filterStatus").value = ""
    syncStatusChips()
    renderFormList()
  }

  function reseedSampleData() {
    if (
      !window.confirm(
        "現在のデータを上書きして、体験用サンプルデータ（フォーム6件・テンプレ3件・回答8件）を再投入しますか？",
      )
    ) {
      return
    }
    state = createSeedState()
    filters.summaryFormId = state.forms[0] ? state.forms[0].id : ""
    filters.responseFormId = ""
    closeRunner()
    resetFormEditor()
    resetTemplateEditor()
    resetResponseEditor()
    persistState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  }

  function resetAllData() {
    if (
      !window.confirm(
        "すべてのフォーム・テンプレート・回答ログを完全に削除して 0 件に初期化しますか？この操作は取り消せません。",
      )
    ) {
      return
    }
    state = { forms: [], templates: [], responses: [] }
    filters.summaryFormId = ""
    filters.responseFormId = ""
    closeRunner()
    resetFormEditor()
    resetTemplateEditor()
    resetResponseEditor()
    persistState()
    renderAll()
    showToast("全データを初期化しました（0件）")
  }

  function renderAll() {
    renderKpis()
    renderRunner()
    renderFormList()
    renderSummaryBoard()
    renderTemplates()
    renderResponses()
    updateQuestionCountHint()
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    $("btnQuickNewForm").addEventListener("click", () => {
      if ($("editingFormId").value) {
        if (!window.confirm("編集中の内容を破棄して新規フォーム作成へ切り替えますか？")) {
          return
        }
      }
      resetFormEditor()
      switchTab("form")
      $("inputFormName").focus()
    })

    // Folder storage buttons
    $("btnBarConnectFolder").addEventListener("click", connectFolder)
    $("btnBarReconnectFolder").addEventListener("click", reconnectFolder)
    $("btnBarDisconnectFolder").addEventListener("click", disconnectFolder)
    $("btnConnectFolder").addEventListener("click", connectFolder)
    $("btnReconnectFolder").addEventListener("click", reconnectFolder)
    $("btnDisconnectFolder").addEventListener("click", disconnectFolder)

    // Search & Filters
    $("searchKeyword").addEventListener("input", (e) => {
      filters.keyword = e.target.value
      renderFormList()
    })
    $("filterCategory").addEventListener("change", (e) => {
      filters.category = e.target.value
      renderFormList()
    })
    $("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      syncStatusChips()
      renderFormList()
    })
    $("btnClearFilters").addEventListener("click", clearAllFilters)
    $("statusChips").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-status-chip]")
      if (!chip) return
      filters.status = chip.dataset.statusChip || ""
      $("filterStatus").value = filters.status
      syncStatusChips()
      renderFormList()
    })

    // Form list delegated actions
    $("formListContainer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "preview-form") {
        openRunner(id)
      } else if (action === "view-summary") {
        filters.summaryFormId = id
        filters.responseFormId = id
        renderSummaryBoard()
        renderResponses()
        switchTab("analytics")
      } else if (action === "edit-form") {
        startEditForm(id)
      } else if (action === "delete-form") {
        const target = state.forms.find((f) => f.id === id)
        if (!target) return
        if (!window.confirm(`フォーム「${target.name}」を削除しますか？`)) return
        state.forms = state.forms.filter((f) => f.id !== id)
        if (runner.activeFormId === id) closeRunner()
        if ($("editingFormId").value === id) resetFormEditor()
        persistState()
        renderAll()
        showToast(`フォーム「${target.name}」を削除しました`)
      } else if (action === "empty-create") {
        resetFormEditor()
        switchTab("form")
      } else if (action === "empty-reseed") {
        reseedSampleData()
      } else if (action === "empty-clear-filters") {
        clearAllFilters()
      }
    })

    // Conditional logic runner interactions
    $("btnCloseRunner").addEventListener("click", closeRunner)
    $("runnerStage").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-runner-action]")
      if (!btn) return
      const action = btn.dataset.runnerAction
      const form = state.forms.find((f) => f.id === runner.activeFormId)
      if (!form) return
      const questions = parseQuestions(form.questionsText)

      if (action === "start") {
        const respInput = $("runnerRespondentInput")
        runner.respondentName = respInput ? respInput.value.trim() : ""
        runner.mode = "question"
        runner.currentIndex = 0
        runner.history = []
        renderRunner()
      } else if (action === "select-choice") {
        const qIdx = runner.currentIndex
        const q = questions[qIdx]
        const cIdx = Number(btn.dataset.choiceIdx)
        const choice = q && q.choices[cIdx]
        if (!choice) return

        let jumpNote = ""
        let nextMode = "question"
        let nextIndex = qIdx + 1

        if (choice.targetType === "end") {
          jumpNote = `「${choice.label}」を選択 → 条件分岐で送信完了へジャンプ`
          nextMode = "done"
        } else if (
          choice.targetType === "question" &&
          choice.targetIndex !== null &&
          choice.targetIndex < questions.length
        ) {
          nextIndex = choice.targetIndex
          if (nextIndex !== qIdx + 1) {
            jumpNote = `「${choice.label}」を選択 → 条件分岐で Q${nextIndex + 1} へジャンプ`
          }
        }

        if (nextMode === "question" && nextIndex >= questions.length) {
          nextMode = "done"
        }

        runner.history.push({
          questionIndex: qIdx,
          prompt: q.prompt,
          answer: choice.label,
          jumpNote,
        })

        if (nextMode === "done") {
          runner.mode = "done"
          submitRunnerResponse(form)
        } else {
          runner.currentIndex = nextIndex
        }
        renderRunner()
      } else if (action === "next-text") {
        const qIdx = runner.currentIndex
        const q = questions[qIdx]
        const freeText = $("runnerFreeText")
        const val = freeText ? freeText.value.trim() : ""
        runner.history.push({
          questionIndex: qIdx,
          prompt: q.prompt,
          answer: val || "（未入力）",
          jumpNote: "",
        })
        if (qIdx + 1 >= questions.length) {
          runner.mode = "done"
          submitRunnerResponse(form)
        } else {
          runner.currentIndex = qIdx + 1
        }
        renderRunner()
      } else if (action === "prev") {
        if (runner.history.length === 0) {
          runner.mode = "welcome"
        } else {
          const prev = runner.history.pop()
          runner.currentIndex = prev.questionIndex
          runner.mode = "question"
        }
        renderRunner()
      } else if (action === "restart") {
        runner.mode = "welcome"
        runner.currentIndex = 0
        runner.history = []
        renderRunner()
      } else if (action === "goto-analytics") {
        filters.summaryFormId = form.id
        filters.responseFormId = form.id
        renderSummaryBoard()
        renderResponses()
        switchTab("analytics")
      } else if (action === "close") {
        closeRunner()
      }
    })

    // Tab 2: Form create/edit
    $("inputQuestions").addEventListener("input", updateQuestionCountHint)

    $("btnApplyTemplate").addEventListener("click", () => {
      const tplId = $("selectTemplateApply").value
      if (!tplId) {
        showToast("反映する質問テンプレートを選択してください")
        return
      }
      const tpl = state.templates.find((t) => t.id === tplId)
      if (!tpl) return
      if ($("inputQuestions").value.trim()) {
        if (!window.confirm("現在入力中の質問リストをテンプレートの内容で上書きしますか？")) {
          return
        }
      }
      $("inputQuestions").value = tpl.questionsText
      updateQuestionCountHint()
      showToast(`テンプレート「${tpl.name}」の質問・分岐を反映しました`)
    })

    $("btnCancelFormEdit").addEventListener("click", () => {
      if (!window.confirm("フォームの編集をキャンセルしますか？未保存の変更は破棄されます。")) {
        return
      }
      resetFormEditor()
      showToast("編集をキャンセルしました")
    })

    $("btnResetFormInputs").addEventListener("click", () => {
      if (!window.confirm("入力中のフォーム内容をクリアしますか？")) return
      resetFormEditor()
    })

    $("tallyForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("inputFormName").value.trim()
      const category = $("inputFormCategory").value
      const status = $("inputFormStatus").value
      const owner = $("inputFormOwner").value.trim()
      const welcomeHeading = $("inputWelcomeHeading").value.trim()
      const questionsText = $("inputQuestions").value.trim()
      const completionMessage = $("inputCompletionMessage").value.trim()

      if (!name || !owner || !welcomeHeading || !questionsText || !completionMessage) {
        showToast("必須項目をすべて入力してください")
        return
      }

      const editingId = $("editingFormId").value
      if (editingId) {
        const target = state.forms.find((f) => f.id === editingId)
        if (target) {
          target.name = name
          target.category = category
          target.status = status
          target.owner = owner
          target.welcomeHeading = welcomeHeading
          target.questionsText = questionsText
          target.completionMessage = completionMessage
          target.updatedAt = nowFormatted()
        }
        if (runner.activeFormId === editingId) {
          runner.mode = "welcome"
          runner.currentIndex = 0
          runner.history = []
        }
        showToast(`フォーム「${name}」を更新しました`)
      } else {
        state.forms.unshift({
          id: generateId("TLY"),
          name,
          category,
          status,
          owner,
          welcomeHeading,
          questionsText,
          completionMessage,
          updatedAt: nowFormatted(),
        })
        showToast(`新規フォーム「${name}」を作成しました`)
      }

      persistState()
      resetFormEditor()
      renderAll()
      switchTab("list")
    })

    // Tab 3: Summary & Responses & Templates
    $("selectSummaryForm").addEventListener("change", (e) => {
      filters.summaryFormId = e.target.value
      renderSummaryBoard()
    })

    $("filterResponseForm").addEventListener("change", (e) => {
      filters.responseFormId = e.target.value
      renderResponses()
    })

    $("responseListContainer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "edit-response") {
        startEditResponse(id)
      } else if (action === "delete-response") {
        const target = state.responses.find((r) => r.id === id)
        if (!target) return
        if (
          !window.confirm(
            `回答ログ（${target.respondent} / ${target.submittedAt}）を削除しますか？`,
          )
        ) {
          return
        }
        state.responses = state.responses.filter((r) => r.id !== id)
        if ($("editingResponseId").value === id) resetResponseEditor()
        persistState()
        renderKpis()
        renderFormList()
        renderSummaryBoard()
        renderResponses()
        showToast("回答ログを削除しました")
      }
    })

    $("btnCancelResponseEdit").addEventListener("click", () => {
      if (!window.confirm("回答ログの編集をキャンセルしますか？")) return
      resetResponseEditor()
    })

    $("responseEditForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const editingId = $("editingResponseId").value
      const target = state.responses.find((r) => r.id === editingId)
      if (!target) return
      target.submittedAt = $("inputResponseDate").value.trim() || target.submittedAt
      target.respondent = $("inputResponseRespondent").value.trim() || target.respondent
      target.formName = $("inputResponseFormName").value.trim() || target.formName
      target.summary = $("inputResponseSummary").value.trim() || target.summary
      persistState()
      resetResponseEditor()
      renderResponses()
      showToast("回答ログを更新しました")
    })

    $("templateListContainer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "edit-template") {
        startEditTemplate(id)
      } else if (action === "delete-template") {
        const target = state.templates.find((t) => t.id === id)
        if (!target) return
        if (!window.confirm(`テンプレート「${target.name}」を削除しますか？`)) return
        state.templates = state.templates.filter((t) => t.id !== id)
        if ($("editingTemplateId").value === id) resetTemplateEditor()
        persistState()
        renderTemplates()
        showToast(`テンプレート「${target.name}」を削除しました`)
      }
    })

    $("btnCancelTemplateEdit").addEventListener("click", () => {
      if (!window.confirm("テンプレートの編集をキャンセルしますか？")) return
      resetTemplateEditor()
    })

    $("templateForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("inputTemplateName").value.trim()
      const useCase = $("inputTemplateUseCase").value.trim()
      const questionsText = $("inputTemplateQuestions").value.trim()

      if (!name || !useCase || !questionsText) {
        showToast("テンプレートの必須項目を入力してください")
        return
      }

      const editingId = $("editingTemplateId").value
      if (editingId) {
        const target = state.templates.find((t) => t.id === editingId)
        if (target) {
          target.name = name
          target.useCase = useCase
          target.questionsText = questionsText
        }
        showToast(`テンプレート「${name}」を更新しました`)
      } else {
        state.templates.unshift({
          id: generateId("TPL"),
          name,
          useCase,
          questionsText,
        })
        showToast(`テンプレート「${name}」を追加しました`)
      }

      persistState()
      resetTemplateEditor()
      renderTemplates()
    })

    // Tab 4: Data management
    $("btnExportFormsCsv").addEventListener("click", exportFormsCsv)
    $("btnExportResponsesCsv").addEventListener("click", exportResponsesCsv)
    $("btnExportJson").addEventListener("click", exportJsonBackup)
    $("inputImportJson").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      if (file) handleJsonImport(file)
      e.target.value = ""
    })
    $("btnReseedSample").addEventListener("click", reseedSampleData)
    $("btnResetAllData").addEventListener("click", resetAllData)
  }

  // Init
  bindEvents()
  renderAll()
  initFolderStorage()
})()
