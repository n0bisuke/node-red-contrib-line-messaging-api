# Release Notes — node-red-contrib-line-messaging-api

記録方式: 破壊的変更を必ず最上部に明記する。バージョンごとに新規エントリを上に追加する。

---

## 0.4.14 (2026-12-11)

### 破壊的変更 ⚠️

- **Node.js要件を 18 → 22 に引き上げ**(`engines: >= 22`)。@line/bot-sdk v11 の要件にあわせた
- **内部実装を @line/bot-sdk v11 に移行**(v10.5.0 → v11.5.0)。Node-REDのフローに「旧仕様」のノードをそのまま使っている場合でも送受信のmsg仕様は不変だが、エラー時のpayload形式が変わる箇所あり(後述)

### 新機能

- **新ノード「Get Message Content」(`getMessageContent`)を追加**
  - メッセージIDから画像・動画・音声・ファイルのバイナリを `api-data.line.me` から取得
  - 入力: `msg.line.event.message.id`(Webhookノード新仕様)→ `msg.messageId` → 文字列 `msg.payload` の優先順
  - 出力形式をノード設定から選択: **Buffer**(既定) / **Base64文字列** / **ファイル保存**(ディレクトリ指定時はファイル名を自動補完、親フォルダ自動作成)
  - 振り分け属性は `msg.line.filetype`(image/video/audio/file)・`msg.line.fileSize`・`msg.line.contentType`・`msg.line.fileName`・`msg.line.filePath` に集約(標準Switchノードで種別ルーティング可)。`msg.payload` / `msg.filename` はエコシステム標準どおりtop-level
  - コンテンツを持たない種別(text/sticker/location等)は事前ガードで明確なエラーを返す
- **Webhookノード編集ダイアログに「Webhook URL」プレビューとコピーボタンを追加**
  - パス入力から `オリジン + httpNodeRoot + パス` の完全なURLをリアルタイム表示
  - コピーボタンでクリップボードへコピー(LINE DevelopersコンソールのWebhook URL登録用)
  - `httpNodeRoot: false` 設定時は非表示
  - locales (ja / en-US) に `Webhook.label.fullUrl / copy / copied / urlHint` を追加

### 変更(内部)

- **@line/bot-sdk v11.5.0 対応**
  - v11で削除されたlegacy `Client` クラスの使用を撤去し、`messagingApi.MessagingApiClient` に統一
    - 対象ノード: ReplyMessage / ReplyMessage_New / PushMessage / PushMessage_New / BloadcastMessage / lineConfig(Bot情報取得)
  - v11の引数スタイル変更に対応:
    - `replyMessage({ replyToken, messages })`
    - `pushMessage({ to, messages })`
    - `broadcast({ messages })`
    - `messages` は必ず配列(1〜5件)
    - ※ `getProfile(userId)` / `getBotInfo()` / `showLoadingAnimation({chatId, loadingSeconds})` / `markMessagesAsReadByToken({markAsReadToken})` は引数スタイル不変
  - PushMessage_Newのエラー処理を修正: legacy(axios)の `error.originalError.response.data` はv11に存在しないため、`HTTPFetchError.body`(レスポンス本文テキスト)を参照する方式へ
- 依存関係: `@line/bot-sdk@^11.5.0`、Node >= 22

### 既知の問題(次バージョンで対応予定)

- getProfileノード: 新仕様のWebhook(msg.payloadが文字列)と合わず、`msg.payload.userId` が常にundefinedになる
- Webhookノード: postbackイベントで `return` 漏れがあり `msg.payload` がundefinedになる
- markAsReadノード: replyToken無しイベントでエラー、成功時に `done()` 呼び出し漏れ
- Webhookノード: `x-line-signature` 署名検証が未実装
- configノード: ~~localeファイルのJSONルートキーが不正~~ → 0.4.14で修正済み
- getMessageContentノード: プレビュー(`/content/preview`)取得と動画・音声の準備待ちリトライ(`/content/transcoding`)は未実装(将来のオプション)

### 移行ガイド

- 0.4.13から0.4.14への更新: パッケージをインストールし直し、Node-REDを再起動するだけ(フローの変更は不要)
- Node.js 22 未満の環境では本バージョンは使用不可(0.4.13以前を維持するか、Node.jsのバージョンを上げてください)
- エラー時のdebug出力: bot-sdk v11ではAPIエラーが `HTTPFetchError`(`.body` にレスポンス本文テキスト、`.status`)として投げられる。旧バージョンの `error.originalError.response.data` を参照していたサブフローは書き換えが必要

---

## 0.4.13 (以前のリリース — 詳細省略)

- markAsReadノード追加、例フロー追加などの既存リリースはリポジトリのgit履歴を参照
