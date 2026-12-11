# TODO — node-red-contrib-line-messaging-api

## 進行中

- [ ] **Webhookノード編集ダイアログに完全URL表示 + コピーボタンを追加**
  - 編集画面で「パス」入力から `httpNodeRoot` + パス のフルURLをプレビュー表示
  - コピーボタンでクリップボードへコピー(LINE管理画面に貼り付けて使う)
  - 対象: `nodes/webhook/webhook.html` + locales (ja / en-US)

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

- [ ] `getProfile/getProfile.js:31` — `msg.payload.userId` 参照が新仕様(webhookがpayloadを文字列化)と不整合 → プロフィール取得が必ず失敗。`msg.line.event.source.userId` を使うべき。グループチャット対応(グループメンバーAPI `/v2/bot/group/{groupId}/member/{userId}`)も未対応
- [ ] `webhook/webhook.js:101` — postbackイベントで `return` 漏れ → `msg.payload` が undefinedになり、後続のReplyが「payload empty」で落ちる
- [ ] `markAsRead/markAsRead.js` — ① token無しイベント(follow/postback等)で400エラー(ガードなし) ② `Object.keys(res)` がnullボディでTypeErrorの可能性 ③ 成功時に `done()` 未呼び ④ `node.error(err, msg.payload)` の第2引数が誤り(本来はmsg) ⑤ エラー時そのまま後続に続行
- [ ] `config/` locale — JSONルートキーが `validation`/`label`(不正) → `lineConfig` に修正が必要。全data-i18nが解決されていない
- [ ] `webhook/webhook.js` — `x-line-signature` の署名検証が未実装(bot-sdk `validateSignature` 使用可)
- [ ] 各ノード共通 — lineConfigノード未接続時、`node.lineConfig.credentials` でTypeError(フォールバックのエラーハンドリングが必要)
- [ ] `loading.html:33` — 存在しないi18nキー参照(+他ノードのキー参照は不可)

## ドキュメント

- [ ] `AGENTS.md` の古い情報を更新(バージョン0.4.1→現行 / bot-sdk v9.5.0→ v11 / `nodes/notify`は既に存在しない / markAsRead・Loading・_new系の記述追加)

## 備考

- 開発はリポジトリ直下を `~/.node-red` に `file:` リンクで接続中。リポジトリ側の変更はNode-RED再起動(またはフルデプロイ)で反映
- npm publish時は `package.json` の `dependencies` が効くので上記リンク方法の問題は開発環境固有
