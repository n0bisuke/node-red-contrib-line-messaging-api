# STATE — 作業の現在地

更新日: 2026-12-11

## 現在の状況

- **直近の作業**: @line/bot-sdk v11.5.0 への移行が完了(legacy `Client` 削除対応済み)。全ノードの `node --check` 通過、legacy Client参照ゼロを確認
- **いま取り組んでいるタスク**: Webhookノード編集ダイアログのURLプレビュー & コピー(todo.md参照)
- **次の一手**: 上のUI実装後、既知バグの getProfile / postback return漏れ に着手予定

## 環境

- リポジトリ: `~/ds/3_project/node-red-contrib-line-messaging-api`
- Node-REDデータディレクトリ: `~/.node-red` — 本リポジトリを `file:../ds/3_project/node-red-contrib-line-messaging-api` でシンボリックリンク
- Node: v26.x (bot-sdk v11 要件 `>=22` を満たす)
- 注意: `file:` リンクなので、依存は**リポジトリ内の node_modules** が使われる。依存を変えたらリポジトリ側で npm install する(パレット管理からの再インストールでは入らない)
- 変更反映: Node-RED再起動 or フルデプロイ

## プロジェクト規約(AGENTS.md要点)

- **msg名前空間規約(2026-12-11確定)**: このパッケージ独自のメタデータは `msg.line.*` 配下に置く(競合回避。例: msg.line.filetype / fileSize / contentType / fileName / filePath / buffer)。`msg.payload` と `msg.filename` はNode-REDエコシステム標準のため例外としてtop-level維持(fileノード等との連携を意図)。新ノードでもこの規約に従う
- i18n は `<nodeType>.label.xxx` 形式でJSONに記述し、`data-i18n` で参照。`data-help-name` 内ではi18n不可(直接英語記述)
- 新ノード追加手順: nodes/配下にディレクトリ → .js/.html → package.json の node-red.nodes に登録

## 直近の決定事項

- 2026-12-11: bot-sdk v11採用を決定。旧ノード(legacy Client依存)も `messagingApi.MessagingApiClient` に全面移行。v10に留まる猶予は取らない
- 2026-12-11: **v11の引数スタイル変更を確認し対応済み**: `replyMessage({replyToken, messages})` / `pushMessage({to, messages})` / `broadcast({messages})` — `messages` は必ず**配列**(単体オブジェクトは400)。これを旧2引数形式のまま呼ぶと `400 - ` (replyToken欠落)になる。`getProfile(userId)` `getBotInfo()` `showLoadingAnimation({chatId, loadingSeconds})` `markMessagesAsReadByToken({markAsReadToken})` は引数スタイル不変
- 2026-12-11: 開発用トンネルは Microsoft Dev Tunnels(`*.jpe1.devtunnels.ms`)。「ポートの可視性=パブリック」必須(デフォルトのプライベートだと認証ゲートが401を返しLINE検証に失敗する。設定反映にラグがあり、public↔privateトグルで反映された実績あり)
- 2026-12-11: **v11 `getMessageContent` の戻り値はNode.jsの`Readable`**(`node:stream`)。Web APIの`getReader()`はない(初回実装で `stream.getReader is not a function` 発生 → 両対応で修正済み)。v11のメソッド群の返り値の型は都度dist実物で確認するのが安全
- CLAUDE.md は削除し AGENTS.md + agents-docs/(todo.md, state.md)へ移行
