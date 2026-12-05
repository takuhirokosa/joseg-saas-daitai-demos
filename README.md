# サブスク代替アプリ 84本 開発ソースコード集｜ジョセG

46歳・プログラミング未経験からAI開発（バイブコーディング）を実践する**ジョセG**が、高額な業務サブスク（kintone・Salesforce・楽楽精算・Lステップ・サイボウズ Office など）の代替としてAIだけで作成した**業務アプリ81本と、個人・フリーランス向けアプリ3本、合計84本分の開発ソースコード一式**です。

すべてのアプリは **HTML / CSS / Vanilla JS（ビルド不要・外部サーバー不要）** で構成されているため、パソコンで `index.html` を開くだけで動き、そのまま AI（Cursor / Claude Code / Antigravity 等）に渡して自社専用に改造できます。

---

## 使い方（自分のAIに渡して自社用に改造する3ステップ）

1. このリポジトリ右上の緑ボタン **「Code」→「Download ZIP」**（または `git clone`）で手元のパソコンにダウンロードする
2. 使いたいアプリのフォルダ（例：`kintone-daitai/`）を丸ごと AI 開発ツール（Cursor / Claude Code / Antigravity 等）で開く
3. 日本語で次のように指示するだけ：
   > 「このアプリの項目を、自社の業務（例：〇〇業の案件管理）に合わせて書き換えて。さらに複数人で同時編集できるように Supabase / Cloudflare D1 へ繋ぐ構成を作って」

---

## 収録アプリ一覧（法人向け・全81本）

| No. | フォルダ（ソースコード） | アプリ名 | ブラウザ体験版 |
| ---: | --- | --- | --- |
| 01 | [`airreserve-daitai`](./airreserve-daitai/) | 自由受付タイプ 店舗予約台帳・顧客メモ｜Airリザーブ代替デモ | [体験版を開く](https://ob.ggvibeai.com/static/demo/airreserve-daitai/) |
| 02 | [`asana-daitai`](./asana-daitai/) | プロジェクト工程＆マイルストーン・タスク進捗ボード｜Asana代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/asana-daitai/) |
| 03 | [`backlog-daitai`](./backlog-daitai/) | 制作・開発案件の課題チケット＆進捗管理ボード｜Backlog代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/backlog-daitai/) |
| 04 | [`board-daitai`](./board-daitai/) | 案件別見積・請求予定＆入金消込ステータス台帳｜board代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/board-daitai/) |
| 05 | [`buffer-daitai`](./buffer-daitai/) | SNS予約投稿カレンダー＆マルチチャネル下書きボード｜Buffer代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/buffer-daitai/) |
| 06 | [`calendly-daitai`](./calendly-daitai/) | 商談・面談の日程調整＆空き枠管理ボード｜Calendly代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/calendly-daitai/) |
| 07 | [`channeltalk-daitai`](./channeltalk-daitai/) | FAQ即検索＆問い合わせ対応ノート｜チャネルトーク代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/channeltalk-daitai/) |
| 08 | [`cybozuoffice-daitai`](./cybozuoffice-daitai/) | 社内掲示板・予定共有＆簡易ワークフローポータル｜サイボウズ Office代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/cybozuoffice-daitai/) |
| 09 | [`formrun-daitai`](./formrun-daitai/) | 問い合わせ対応ボード｜formrun代替・動作体験版（社内台帳・代理入力用） | [体験版を開く](https://ob.ggvibeai.com/static/demo/formrun-daitai/) |
| 10 | [`haihaimail-daitai`](./haihaimail-daitai/) | 法人メール配信文面＆取引先リスト・配信履歴ボード｜配配メール代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/haihaimail-daitai/) |
| 11 | [`hubspot-daitai`](./hubspot-daitai/) | 小規模営業パイプライン＆商談ステージ管理ボード｜HubSpot代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/hubspot-daitai/) |
| 12 | [`jobcan-kintai-daitai`](./jobcan-kintai-daitai/) | シフト・出退勤打刻＆月次勤怠集計ボード｜ジョブカン勤怠代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/jobcan-kintai-daitai/) |
| 13 | [`jooto-daitai`](./jooto-daitai/) | チェックリスト付きカンバン進捗管理ボード｜Jooto代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/jooto-daitai/) |
| 14 | [`kingoftime-daitai`](./kingoftime-daitai/) | シンプル打刻・勤務集計台帳｜KING OF TIME代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/kingoftime-daitai/) |
| 15 | [`kintone-daitai`](./kintone-daitai/) | 小規模チーム業務台帳｜kintone代替・動作体験版（案件・顧客・タスク管理） | [体験版を開く](https://ob.ggvibeai.com/static/demo/kintone-daitai/) |
| 16 | [`lmessage-daitai`](./lmessage-daitai/) | LINE配信シナリオ＆タグ分類・友だち管理ボード｜L Message代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/lmessage-daitai/) |
| 17 | [`lstep-daitai`](./lstep-daitai/) | LINE友だちタグ台帳＆診断フォーム｜Lステップ代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/lstep-daitai/) |
| 18 | [`mailchimp-daitai`](./mailchimp-daitai/) | メルマガ読者リスト＆配信文面・タグ管理ボード｜Mailchimp代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/mailchimp-daitai/) |
| 19 | [`make-daitai`](./make-daitai/) | 自動化シナリオ設計＆GAS/Webhookコード生成ボード｜Make代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/make-daitai/) |
| 20 | [`misoca-daitai`](./misoca-daitai/) | 見積書・請求書ドラフト作成＆印刷・発行履歴台帳｜Misoca代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/misoca-daitai/) |
| 21 | [`notepm-daitai`](./notepm-daitai/) | 社内Wiki・業務手順書＆更新履歴管理ボード｜NotePM代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/notepm-daitai/) |
| 22 | [`notion-daitai`](./notion-daitai/) | 社内マニュアル・ナレッジ＆案件DBボード｜Notion代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/notion-daitai/) |
| 23 | [`notta-daitai`](./notta-daitai/) | 会議議事録＆決定事項・宿題（ToDo）管理ボード｜Notta代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/notta-daitai/) |
| 24 | [`peraichi-daitai`](./peraichi-daitai/) | LP構成管理＆1枚HTML即生成ビルダー｜ペライチ代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/peraichi-daitai/) |
| 25 | [`rakurakuseisan-daitai`](./rakurakuseisan-daitai/) | 少人数向け交通費・立替経費申請＆承認集計台帳｜楽楽精算代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/rakurakuseisan-daitai/) |
| 26 | [`relation-daitai`](./relation-daitai/) | 複数チャネル問い合わせ＆二重返信防止ステータス管理ボード｜Re:lation代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/relation-daitai/) |
| 27 | [`reserva-daitai`](./reserva-daitai/) | イベント・教室予約＆受付台帳｜RESERVA代替デモ（広告なし・件数上限なし） | [体験版を開く](https://ob.ggvibeai.com/static/demo/reserva-daitai/) |
| 28 | [`salesforce-daitai`](./salesforce-daitai/) | 少人数向けSFA＆商談フェーズ・売上予測台帳｜Salesforce代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/salesforce-daitai/) |
| 29 | [`socialdog-daitai`](./socialdog-daitai/) | SNS投稿キュー＆ネタ帳｜SocialDog代替・無料体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/socialdog-daitai/) |
| 30 | [`stores-yoyaku`](./stores-yoyaku/) | カルテ＆予約ノート｜店舗内台帳・動作体験版（スタッフ代理入力用） | [体験版を開く](https://ob.ggvibeai.com/static/demo/stores-yoyaku/) |
| 31 | [`studio-daitai`](./studio-daitai/) | コーポレートサイト構成管理＆静的HTML生成ボード｜STUDIO代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/studio-daitai/) |
| 32 | [`tayori-daitai`](./tayori-daitai/) | FAQ作成＆問い合わせ受付・対応管理ボード｜Tayori代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/tayori-daitai/) |
| 33 | [`timerex-daitai`](./timerex-daitai/) | チーム日程調整＆会議室・空き枠管理ボード｜TimeRex代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/timerex-daitai/) |
| 34 | [`tldv-daitai`](./tldv-daitai/) | 商談録画タイムスタンプ＆要点クリップ・フォロー管理ボード｜tl;dv代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/tldv-daitai/) |
| 35 | [`trello-daitai`](./trello-daitai/) | カンバン式タスク＆期限・担当者管理ボード｜Trello代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/trello-daitai/) |
| 36 | [`typeform-daitai`](./typeform-daitai/) | 1問1答アンケート作成＆回答集計ボード｜Typeform代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/typeform-daitai/) |
| 37 | [`utage-daitai`](./utage-daitai/) | ファネル・ステップ配信＆会員講座設計ボード｜UTAGE代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/utage-daitai/) |
| 38 | [`zaico-daitai`](./zaico-daitai/) | 入出庫記録＆在庫残数・発注点アラート台帳｜zaico代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/zaico-daitai/) |
| 39 | [`zapier-daitai`](./zapier-daitai/) | GAS自動化ワークベンチ｜Zapier代替・GASコード生成＆タスク課金試算（体験版） | [体験版を開く](https://ob.ggvibeai.com/static/demo/zapier-daitai/) |
| 40 | [`zendesk-daitai`](./zendesk-daitai/) | 問い合わせチケット＆SLA対応ボード｜Zendesk代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/zendesk-daitai/) |
| 41 | [`zohocrm-daitai`](./zohocrm-daitai/) | 顧客カルテ＆商談履歴・フォロー期日管理ボード｜Zoho CRM代替・動作体験版 | [体験版を開く](https://ob.ggvibeai.com/static/demo/zohocrm-daitai/) |

---

## 法人導入・本番化のご相談／もっと学びたい方へ

- **自社専用アプリの本番化・クラウドDB接続・ログイン実装をジョセGへ相談したい（法人・経営者向け）**：  
  [アプリ開発の料金と頼み方（制作29.7万円〜）](https://ob.ggvibeai.com/app-kaihatsu)
- **自分でAI自作・改造して事業や売上を伸ばしたい（個人事業主・社長向け）**：  
  [AIマネタイズラボ＆無料オープンチャット「ジョセG開発室」](https://ob.ggvibeai.com/ai-monetize-lab)

※本リポジトリのコードは [MIT License](./LICENSE) で公開しています。検証・学習・改造の土台としてご自由にご活用いただけます（利用は自己責任・個別サポート対象外）。

## 追加アプリ一覧（Batch 10〜19：40本追加・合計81本）

| フォルダ | 対象ツール | アプリ概要 |
| --- | --- | --- |
| [makeleaps-daitai](./makeleaps-daitai/) | MakeLeaps | 見積・請求・入金ステータス管理台帳 |
| [billone-daitai](./billone-daitai/) | Bill One | 受領請求書・支払予定＆承認管理台帳 |
| [mazrica-daitai](./mazrica-daitai/) | Mazrica Sales（旧Senses） | 少人数向け営業案件パイプラインボード |
| [sansan-daitai](./sansan-daitai/) | Sansan | 法人名刺・取引先コンタクト管理台帳 |
| [tol-daitai](./tol-daitai/) | TOL（トル） | 店舗・サロン予約＆顧客カルテ台帳 |
| [coubic-daitai](./coubic-daitai/) | Coubic（クービック） | 教室・レッスン予約＆回数券管理ボード |
| [airshift-daitai](./airshift-daitai/) | Airシフト | スタッフシフト希望収集＆割当管理表 |
| [smaregi-daitai](./smaregi-daitai/) | スマレジ | 小規模店舗向け日次売上・簡易在庫メモ台帳 |
| [kaonavi-daitai](./kaonavi-daitai/) | カオナビ | 社員スキル・1on1面談・評価カルテ台帳 |
| [herp-daitai](./herp-daitai/) | HERP Hire | 採用候補者・選考進捗管理ボード |
| [airwork-daitai](./airwork-daitai/) | Airワーク 採用管理 | 求人応募者・面接日程＆合否管理台帳 |
| [touchontime-daitai](./touchontime-daitai/) | Touch On Time | 少人数向け出退勤・打刻＆残業集計台帳 |
| [teachme-biz-daitai](./teachme-biz-daitai/) | Teachme Biz | ステップ形式の業務マニュアル作成・共有帳 |
| [esa-daitai](./esa-daitai/) | esa | チーム向けMarkdownナレッジ＆議事録Wiki |
| [kibela-daitai](./kibela-daitai/) | Kibela | 社内ドキュメント・ノウハウ共有ボード |
| [stock-daitai](./stock-daitai/) | Stock | 案件別ノート＆タスク一元管理ボード |
| [questant-daitai](./questant-daitai/) | Questant | アンケート作成・回答集計ダッシュボード |
| [surveymonkey-daitai](./surveymonkey-daitai/) | SurveyMonkey | 顧客満足度・NPS調査＆回答集計ボード |
| [peatix-daitai](./peatix-daitai/) | Peatix | セミナー・勉強会申込＆出席管理台帳 |
| [connpass-daitai](./connpass-daitai/) | connpass | イベント開催・参加者受付＆アンケート台帳 |
| [intercom-daitai](./intercom-daitai/) | Intercom | 顧客サポート受信箱＆FAQナレッジ台帳 |
| [freshdesk-daitai](./freshdesk-daitai/) | Freshdesk | チケット管理・対応ステータス＆SLAボード |
| [yaritori-daitai](./yaritori-daitai/) | yaritori | 共有メール対応・二重返信防止ボード |
| [maildealer-daitai](./maildealer-daitai/) | メールディーラー | 問い合わせメール担当者割当＆進捗台帳 |
| [myasp-daitai](./myasp-daitai/) | MyASP（マイスピー） | メルマガ読者・ステップ配信設計台帳 |
| [blastmail-daitai](./blastmail-daitai/) | ブラストメール | 顧客リスト分類・配信履歴＆開封管理表 |
| [bownow-daitai](./bownow-daitai/) | BowNow | 見込み客スコアリング＆商談化管理ボード |
| [satori-daitai](./satori-daitai/) | SATORI | リード獲得経路・ナーチャリング管理台帳 |
| [monday-daitai](./monday-daitai/) | monday.com | プロジェクト進捗・工数＆ステータスボード |
| [clickup-daitai](./clickup-daitai/) | ClickUp | タスク・優先度・期限の一元管理ボード |
| [wrike-daitai](./wrike-daitai/) | Wrike | 案件スケジュール・マイルストーン管理表 |
| [toggl-daitai](./toggl-daitai/) | Toggl Track | 案件別作業時間・稼働工数＆時給集計ボード |
| [hubble-daitai](./hubble-daitai/) | Hubble | 契約書バージョン・更新期限アラート台帳 |
| [conpass-daitai](./conpass-daitai/) | ConPass | 契約書保管・自動更新チェック管理表 |
| [josys-daitai](./josys-daitai/) | ジョーシス | 社内PC・IT機器＆SaaSアカウント棚卸し台帳 |
| [logiless-daitai](./logiless-daitai/) | LOGILESS | 小規模EC向け受注・出荷ステータス管理台帳 |
| [airtable-daitai](./airtable-daitai/) | Airtable | ノーコードリレーショナル業務DBボード |
| [glide-daitai](./glide-daitai/) | Glide | スマホ対応・現場報告＆日報アプリ台帳 |
| [spir-daitai](./spir-daitai/) | Spir（スピア） | チーム日程調整・空き枠共有＆商談管理ボード |
| [garoon-daitai](./garoon-daitai/) | サイボウズ Garoon | 社内掲示板・回覧板＆設備予約ポータル |

---

## 個人・フリーランス向けアプリ（3本）

ひとりで使う前提の、個人起業家・フリーランス向けの代替アプリです。

| フォルダ（ソースコード） | 対象ツール | アプリ概要 | ブラウザ体験版 |
| --- | --- | --- | --- |
| [nittei-chosei-kojin-daitai](./nittei-chosei-kojin-daitai/) | Calendly / TimeRex | 日程調整・予約ページ ひとり用 | [体験版を開く](https://ob.ggvibeai.com/static/demo/nittei-chosei-kojin-daitai/) |
| [form-kojin-daitai](./form-kojin-daitai/) | Tally / Typeform | 申込フォーム作成・回答管理 | [体験版を開く](https://ob.ggvibeai.com/static/demo/form-kojin-daitai/) |
| [seikyusho-kojin-daitai](./seikyusho-kojin-daitai/) | Misoca / MakeLeaps / board | フリーランス請求書台帳 | [体験版を開く](https://ob.ggvibeai.com/static/demo/seikyusho-kojin-daitai/) |

---

## ライセンス・ご注意

- [MIT License](./LICENSE)：個人・仕事を問わず、改造・再配布は自由です。著作権表示だけ残してください。
- 各アプリは、名前を挙げたサービスの代わりとして独自に作ったものです。各サービスの公式品ではなく、提供元とは関係ありません。サービス名・商標は各社のものです。
