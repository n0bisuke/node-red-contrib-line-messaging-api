# TODO — node-red-contrib-line-messaging-api

番号で管理する。着手時は「#0N 着手」、完了時は完了セクションへ移動して [x] を付ける。

## 未着手(優先度順・番号で参照)

- [ ] **#01 publish前の軽微修正**(0.4.14に含めてよい)
  - (a) `.npmignore` に `env.js` を追加(クレデンシャル洩れ防止)
  - (b) package.json に `bugs: https://github.com/n0bisuke/node-red-contrib-line-messaging-api/issues` を追加(Flow Libraryスコアカード対策)
  - (c) package.json の `"main": "line.js"`(存在しないファイル)を削除
  - (d) AGENTS.md の古い記述を更新(v0.4.x現行 / bot-sdk v11 / notify削除済み / markAsRead・Loading・_new系・getMessageContentの記述追加)

- [ ] **#02 getProfileノードの機能バグ修正**
  - `nodes/getProfile/getProfile.js` — `msg.payload.userId` 参照が新仕様(webhookがpayloadを文字列化)と不整合 → 必ず失敗
  - 正しくは `msg.line.event.source.userId` を参照
  - グループチャット対応: `source.groupId` がある場合は グループメンバーAPI `/v2/bot/group/{groupId}/member/{userId}` を使用
  - あわせてlineConfig未接続クラッシュも #06と共通対応

- [ ] **#03 webhook.js の postback return漏れ**
  - `nodes/webhook/webhook.js` — 約101行目、通常postbackで `return` が無く `msg.payload = undefined` になり、後続Replyが「payload empty」で落ちる

- [ ] **#04 markAsReadノードの後処理修正**
  - ① token無しイベント(follow/postback等)でリクエストを飛ばさないガード
  - ② `Object.keys(res)` がnullボディでTypeErrorの可能性(Langノードの `res &&` ガードと同様に)
  - ③ 成功時に `done()` が未呼び
  - ④ `node.error(err, msg.payload)` の第2引数は `msg` が正
  - ⑤ エラー時にpayloadを書き換えて後続に続行する挙動の見直し

- [ ] **#05 Webhook署名検証の実装**
  - `x-line-signature` 未検証。bot-sdk の `validateSignature(body, secret, signature)` で先頭ミドルウェアを入れる
  - トークン未設定時の挙動も定義(例: 無効なら401)

- [ ] **#06 lineConfig未接続時のクラッシュガード(共通化)**
  - getProfile / getBotInfo / markAsRead / getMessageContent / bloadcast / limit の6ノードが `node.lineConfig.credentials` でTypeError
  - 依存解決 + トークン検証は共通ヘルパー(`nodes/_common/` 等)にまとめるのが望ましい(#02と同時着手推奨)

- [ ] **#07 getMessageContent のオプション**
  - ① 「プレビュー取得」チェック(image/videoで `/content/preview` サムネイル)
  - ② 「準備完了を待つ」(video/audioで `/content/transcoding` を確認し最大N秒リトライ)

- [ ] **#08 getMessageContent の例フロー追加**
  - Webhook → getMessageContent → Switch(msg.line.filetype) → image/audio/video の各処理
  - ユーザーの実機で動いたフローを例にする(フォルダ: `examples/getMessageContent/`)

- [ ] **#09 軽微な修正・片付け**
  - `loading.html` — 存在しないi18nキー参照 `getProfile.desc.lineConfig` の除去
  - _new系ノードのクレデンシャルUI整理(旧ノードとの重複の解消は要議論)
  - 将来的に旧ノード群(ReplyMessage/PushMessage)の廃止計画検討

- [ ] **#10 最小テスト・CI**
  - `node --check` スイープ + GitHub Actions(ノード読み込みスモークテスト)
  - publishワークフローも検討

## 進行中

- (なし — #01〜#10 のどれでも着手可能)

## 完了

- [x] getMessageContentノードを新規作成(2026-12-11、実機テスト通過)
  - `nodes/getMessageContent/` (.js / .html / locales ja・en-US)
  - `messagingApi.MessagingApiBlobClient`(baseURL: https://api-data.line.me)の `getMessageContentWithHttpInfo` を使用
  - 入力: `msg.line.event.message.id`(新仕様webhook)→ `msg.messageId` → 文字列 `msg.payload` の優先順
  - v11はNode.js `Readable` を返すためノード内でBuffer化(Web ReadableStreamにも両対応)
  - **出力形式セレクタ**: Buffer / Base64(元Bufferは`msg.line.buffer`) / ファイル保存(ディレクトリならファイル名自動補完)
  - メタデータは `msg.line.*` 名前空間に集約。msg.payload・msg.filenameのみtop-level(エコシステム標準)
  - コンテンツ無し種別は事前ガード、fileノードとの連携はmsg.filename経由
  - 実機テスト: 画像取得・ファイル保存成功(ユーザー)
- [x] Webhookノード編集ダイアログのURLプレビュー + コピーボタン + 注意書き(2026-12-11)
- [x] @line/bot-sdk v11.5.0 移行(legacy Client削除・引数スタイル変更・engines>=22)(2026-12-11)
- [x] ローカル開発環境の依存不足解消(リポジトリ内で npm install)(2026-12-11)
- [x] LINE検証401問題 → Dev Tunnelsのポート可視性をパブリックに(2026-12-11)
- [x] Pushノードに「Webhook元の送信者に自動送信」オプション(autoTarget・オプトイン) + 旧pushのlocale名前空間修正(2026-12-11)
- [x] configノード: locale名前空間修正 + LINE Developersコンソールリンク(チャネルID取得)(2026-12-11)
- [x] README2種の更新(ノード一覧・要件Node22・v0.4.14ノート) + 依存latest(body-parser 2.4.0 / cors 2.8.6) + examples再配置(ノード別フォルダ)(commit 08f5277)

## 備考

- 開発はリポジトリ直下を `~/.node-red` に `file:` リンクで接続中。リポジトリ側の変更はNode-RED再起動(またはフルデプロイ)で反映
- npm publish時は `package.json` の `dependencies` が効く(リンク方法の問題は開発環境固有)
- publish手順: `npm login`(ユーザー操作) → `npm publish`(実行前に承認)
