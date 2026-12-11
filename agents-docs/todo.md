# TODO — node-red-contrib-line-messaging-api

## 進行中

- [x] **getMessageContentノードを新規作成**(2026-12-11、実機テスト通過)
  - `nodes/getMessageContent/` (.js / .html / locales ja・en-US)
  - `messagingApi.MessagingApiBlobClient`(baseURL: https://api-data.line.me)の `getMessageContentWithHttpInfo` を使用
  - 入力: `msg.line.event.message.id`(新仕様webhook)→ `msg.messageId` → 文字列 `msg.payload` の優先順
  - v11はNode.js `Readable` を返すためノード内でBuffer化(Web ReadableStreamにも両対応)
  - **出力形式セレクタ**: Buffer / Base64(payload=base64, 元Bufferは`msg.line.buffer`) / ファイル保存(payload=保存先パス, パスがディレクトリならファイル名自動補完)
  - メタデータは `msg.line.*` 名前空間に集約(filetype/fileSize/contentType/fileName/filePath)。msg.payload・msg.filenameのみtop-level(エコシステム標準)
  - コンテンツ無し種別(text/sticker等)は事前ガード、fileノードとの連携はmsg.filename経由
  - 実機テスト: 画像取得・ファイル保存成功(ユーザー)
- [ ] **Webhookノード編集ダイアログに完全URL表示 + コピーボタンを追加**(実装済、ユーザー確認待ち)

## 依存・基盤(完了)

- [x] @line/bot-sdk を v10 → **v11.5.0** に移行 (2026-12-11)
  - legacy `Client` (v11で削除) → `messagingApi.MessagingApiClient` に置換
  - 対象: config / reply / push / bloadcast / _new/reply / _new/push
  - **v11の引数スタイル変更対応**: `replyMessage({replyToken, messages})`, `pushMessage({to, messages})`, `broadcast({messages})` — messagesは必ず配列
  - `_new/push` のエラー処理を `HTTPFetchError` (`error.body` はテキスト) に修正
  - engines: node >= 22 に更新
- [x] ローカル開発環境の依存不足解消(リポジトリ内で npm install)
- [x] LINE検証401問題 → Dev Tunnelsのポート可視性をパブリックに変更で解決(2026-12-11)
- [x] v11対応後のreply/push/broadcastの動作確認(ユーザー実機テストでreply成功・2026-12-11)
- [x] リリースノート作成(`agents-docs/release-notes.md` / 0.4.14) + package.json のバージョン更新

## 未コミットの変更(リリース用)

現在の作業ツリーには 0.4.14 分の変更がすべて含まれている。npm publish / git commit を行う場合は:
- package.json(version 0.4.14, deps, engines)
- nodes/ 以下の7ファイル(webhook.html + locales 2 + config/reply/push/bloadcast/_new/reply/_new/push)
- agents-docs/ は publish 対象外にするなら .npmignore に追加するか要検討

## 既知バグ(未着手)

- [x] **Pushノードに「Webhook元の送信者に自動送信」オプション追加**(2026-12-11、オプトインチェックボックス・デフォルトOFF)
  - 送信先解決順: `msg.targetId` → ノード設定のUser/Group ID → チェックON時は `msg.line.event.source` の userId / groupId / roomId
  - 対象: PushMessage_New と PushMessage(旧) の両方
  - 旧pushのlocaleルートキー `push` → `PushMessage` に修正(i18nバグ解消・en-US追加)
- [ ] getMessageContent のオプション実装候補: ① 「プレビュー取得」チェック(image/videoで `/content/preview` サムネイル) ② 「準備完了を待つ」(video/audioで `/content/transcoding` を確認し最大N秒リトライ)
- [ ] getMessageContent の例フロー作成(Webhook → getMessageContent → Switch(msg.filetype) → image/audio/video それぞれの後続処理)

- [ ] `getProfile/getProfile.js:31` — `msg.payload.userId` 参照が新仕様(webhookがpayloadを文字列化)と不整合 → プロフィール取得が必ず失敗。`msg.line.event.source.userId` を使うべき。グループチャット対応(グループメンバーAPI `/v2/bot/group/{groupId}/member/{userId}`)も未対応
- [ ] `webhook/webhook.js:101` — postbackイベントで `return` 漏れ → `msg.payload` が undefinedになり、後続のReplyが「payload empty」で落ちる
- [ ] `markAsRead/markAsRead.js` — ① token無しイベント(follow/postback等)で400エラー(ガードなし) ② `Object.keys(res)` がnullボディでTypeErrorの可能性 ③ 成功時に `done()` 未呼び ④ `node.error(err, msg.payload)` の第2引数が誤り(本来はmsg) ⑤ エラー時そのまま後続に続行
- [x] `config/` locale — JSONルートキーが `lineConfig` になるよう修正済み(2026-12-11)。data-i18n参照キーも `lineConfig.label.xxx` に統一
- [x] configノードの「Bot名＆アイコンを取得」でチャネルIDを取得(`/v2/oauth/verify` の `client_id`)し、LINE Developersコンソール(Messaging API設定)へのリンクを表示(2026-12-11)
- [ ] `webhook/webhook.js` — `x-line-signature` の署名検証が未実装(bot-sdk `validateSignature` 使用可)
- [ ] 各ノード共通 — lineConfigノード未接続時、`node.lineConfig.credentials` でTypeError(フォールバックのエラーハンドリングが必要)
- [ ] `loading.html:33` — 存在しないi18nキー参照(+他ノードのキー参照は不可)

## ドキュメント

- [ ] `AGENTS.md` の古い情報を更新(バージョン0.4.1→現行 / bot-sdk v9.5.0→ v11 / `nodes/notify`は既に存在しない / markAsRead・Loading・_new系の記述追加)

## 備考

- 開発はリポジトリ直下を `~/.node-red` に `file:` リンクで接続中。リポジトリ側の変更はNode-RED再起動(またはフルデプロイ)で反映
- npm publish時は `package.json` の `dependencies` が効くので上記リンク方法の問題は開発環境固有
