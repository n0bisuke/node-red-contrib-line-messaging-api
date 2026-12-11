# node-red-contrib-line-messaging-api

[English version](README.md)

LINE Messaging APIのNode-REDノードです。  
Node-REDのビジュアルプログラミングインターフェースで簡単にLINE Botを構築できます。

---

## このプロジェクトについて

このパッケージはLINE Messaging APIと統合するためのNode-REDノードを提供し、Node-REDのビジュアルフローエディターを使用してLINE Botを作成できます。Webhook、メッセージ送信、LINE Botイベントの処理をシンプルなドラッグアンドドロップノードで実現できます。

---

## インストール

Node-REDのルートディレクトリで以下のコマンドを実行してください：

```sh
npm install node-red-contrib-line-messaging-api
```

またはNode-REDのパレットマネージャーを使用：

1. Node-REDメニューを開く
2. 「パレットの管理」を選択
3. 「ノードを追加」タブをクリック
4. 「line-messaging-api」を検索
5. インストールをクリック

---

## 設定

### LINE Bot設定ノード

LINE Botの認証情報（チャンネルシークレット、チャンネルアクセストークン）を保存する設定ノードです。このバックグラウンドノードはエディターには表示されず、ReplyやPushノードの設定UIからアクセスできます。

> ![](https://i.gyazo.com/1443049286c39432bcf08647dcbff893.gif)

作成したLINE Bot設定は複数のReplyノードやPushノードで共有できます。

---

## 利用できるAPIと利用イメージ

### Webhook & Reply Message

1. Webhookノードを配置し、ダブルクリックで設定を開き、指定した `/path` と自身のホスト名の組み合わせ（Webhook URL）を、LINE Developersであらかじめ作成したMessaging APIに登録します。
2. ReplyMessageノードを配置し、チャネルのシークレットとアクセストークンを設定します。
3. WebhookノードとReplyMessageノードを接続してLINEにメッセージを送るとオウム返しBotができます。
   [![Image from Gyazo](https://i.gyazo.com/7da2dbecfc69515edf852cf7a26d9196.gif)](https://gyazo.com/7da2dbecfc69515edf852cf7a26d9196)
4. WebhookノードとReplyMessageノードの中間で `msg.payload` をうまく作成すると様々なメッセージが送れます。文字列を指定すると通常のテキストメッセージに、[LINEで定義されているメッセージオブジェクト](https://developers.line.biz/ja/reference/messaging-api/#message-objects)を指定すればそのメッセージを返信することができます。

### Push Message

Pushメッセージを送るときにmsg.payloadにテキストを入れることでテキストメッセージの送信ができます。

> ![](https://i.gyazo.com/1562a3e4539469515c798d9e3c50d052.gif)

#### テキストメッセージv2でユーザーにメンション

Pushメッセージを送るときにmsg.payloadに`{hoge}`などのテキストを入れつつ、msg.substitutionを設定することでテキストメッセージv2を使ってユーザーにメンションすることができます。

- msg.payload: `Welcome, {user1}! {laugh}\n{everyone} There is a newcomer!`
- msg.substitution: 

```json
{"user1": {"type": "mention", "mentionee": {"type": "user", "userId": "Uxxxxxxxxxxxx"}},"laugh": {"type": "emoji","productId": "670e0cce840a8236ddd4ee4c","emojiId": "002"},"everyone": {"type": "mention","mentionee": {"type": "all"}}}
```

> ![](https://i.gyazo.com/3fa696275f53251bf99e7a1354183d72.png)

#### 任意のメッセージ

msg.payloadに配列や[メッセージオブジェクト](https://developers.line.biz/ja/reference/messaging-api/#message-objects)を設定することで任意のメッセージを送信できます。

```js
msg.payload = [
    {
        type: "text",
        text: "hogehoge",
    },
    {
        type: "image",
        originalContentUrl: 'https://i.gyazo.com/e772c3b48a07716226f7184d7f417cda.png',
        previewImageUrl: 'https://i.gyazo.com/e772c3b48a07716226f7184d7f417cda.png'
    }
]

return msg;
```

#### Webhook元の送信者に自動送信(autoTarget)

Pushメッセージノードの「Webhook元の送信者に自動送信する」チェックを有効にすると、ノード設定・`msg.targetId`ともに未指定のとき、`msg.line.event.source` のユーザーID(グループイベントならグループID)にpush送信します。Webhook → Pushを直結するだけで「送ってくれた本人に返信」が作れます(デフォルトはOFF=オプトイン)。

### 送信メッセージのアイコンと表示名のカスタマイズ(sender)

メッセージオブジェクトに `sender` を付けることで、送信するメッセージバブルだけ別の名前とアイコンを表示できます(reply / push / multicast / narrowcast / broadcast の各メッセージで使用可能)。

```js
msg.payload = {
    type: "text",
    text: "こんにちは、私はコニーです!!",
    sender: {
        name: "コニー",
        iconUrl: "https://example.com/cony.png"
    }
};
```

表示は「コニー from アカウント名」のようになり、なりすまし防止のため `from 'アカウント名'` が付きます。チャットリストや友達リストの Official Account 本体のアイコン・名前は変更されません(BOTアカウント自体のアイコン変更はAPIでは行えず、LINE Official Account Managerで行います)。

> https://developers.line.biz/ja/docs/messaging-api/icon-nickname-switch/

### Broadcast Message

友達全員にメッセージ配信します。

> ![](https://i.gyazo.com/ef7c655a74e85e23db5ee156e5490e15.png)

### Loading

ローディングアニメーションを表示させます。

> ![](https://i.gyazo.com/355a5f5cca896740eaa50a7b9d76a8fc.gif)
> https://developers.line.biz/ja/reference/messaging-api/#display-a-loading-indicator

### getProfile

ユーザーの情報を取得します。
https://developers.line.biz/ja/reference/messaging-api/#get-profile

### getBotInfo

BOTの情報を取得します。
https://developers.line.biz/ja/reference/messaging-api/#get-bot-info

### markAsRead

`msg.line.event.message.markAsReadToken` を使って、ユーザーが送信したメッセージを既読にします。
https://developers.line.biz/ja/reference/messaging-api/#mark-as-read

### getMessageContent

ユーザーが送信した画像・動画・音声・ファイルのバイナリを `api-data.line.me` から取得します。

- 入力: `msg.line.event.message.id`(Webhookノード新仕様)→ `msg.messageId` → 文字列の `msg.payload`(この順で判定)
- 出力形式をノード設定から選択:
  - **Buffer(既定)**: `msg.payload` にバイナリ。画像なら以降の `画像` ノードへそのまま渡せます
  - **Base64**: `msg.payload` にbase64文字列(元のBufferは `msg.line.buffer`)
  - **ファイル保存**: 指定パス(またはOSのtemp dir)に書き込み `msg.payload` にそのパスを設定。パスがディレクトリの場合はファイル名を自動補完します
- 振り分け属性は `msg.line` 名前空間に格納: `msg.line.filetype`(`image` / `video` / `audio` / `file`)・`msg.line.fileSize`・`msg.line.contentType`・`msg.line.fileName`
- 標準のswitchノードで `msg.line.filetype` を見れば種別ごとにルーティングできます
- text / sticker / location などコンテンツを持たない種別は明確なエラーを返します

```sh
# 例: Webhook → getMessageContent → switch(msg.line.filetype)
#     ├ image → 画像表示 / 外部API送信
#     ├ video → 動画処理
#     ├ audio → 音声処理
#     └ file  → ファイル保存
```

https://developers.line.biz/ja/reference/messaging-api/#get-content

---

## msg.line 名前空間リファレンス

本パッケージのノードが出力する独自のメタデータは、他ノードとの競合を避けるためすべて `msg.line` 配下に格納します。Node-RED標準の慣例に従う `msg.payload` と `msg.filename`(coreのfileノード等との連携用)のみ例外としてtop-levelに置きます。

| プロパティ | 出力元 | 内容 |
|---|---|---|
| `msg.line.event` | Webhook | LINEの個別Webhookイベントオブジェクト(新仕様) |
| `msg.line.destination` | Webhook | メッセージの送信先チャネルID |
| `msg.line.events` | Webhook | 受信した全イベントの生配列 |
| `msg.line.filetype` | getMessageContent | 取得コンテンツの種別: `image` / `video` / `audio` / `file`(イベントの種別を優先、無い場合はContent-Typeから推定) |
| `msg.line.fileSize` | getMessageContent | バイト数 |
| `msg.line.contentType` | getMessageContent | レスポンスのContent-Type |
| `msg.line.fileName` | getMessageContent | 拡張子補完後のファイル名(`msg.filename`と同値) |
| `msg.line.filePath` | getMessageContent | **出力形式=ファイル保存時のみ**、実際に書き込んだパス |
| `msg.line.buffer` | getMessageContent | 取得した元のバイナリBuffer(全出力形式で常時利用可。ファイル保存時も後段でバイナリが必要なときに使用) |
| `msg.line.markAsReadError` | markAsRead | 既読処理が失敗した際のエラー情報(フローは継続) |
| `msg.line.response` | 送信系ノード(reply / push) | LINEの応答ボディ(成功時は`{}`) |
| `msg.line.sentTo` | push | 実際の送信先ID(宛先が自動解決された場合も含む) |
| `msg.line.event.message.markAsReadToken` | Webhook | 既読用トークン(markAsReadノードへの入力に使用) |

新規ノード・新機能でもこのパターンに従います(独自プロパティは `msg.line.*` に置く)。

---

## ノードタイプ

| ノードタイプ | 説明 |
|------------|------|
| **Webhook** | LINE プラットフォームからのwebhookを受信 |
| **Reply Message** | リプライトークンを使用して返信メッセージを送信 |
| **Push Message** | 特定のユーザーにプッシュメッセージを送信 |
| **Broadcast Message** | Bot友達全員にメッセージを送信 |
| **Loading** | ローディングインジケーターを表示 |
| **Get Profile** | ユーザープロフィール情報を取得 |
| **Get Bot Info** | Bot情報を取得 |
| **Mark As Read** | ユーザーのメッセージを既読にする |
| **Get Message Content** | ユーザーが送信したメディアコンテンツ(画像/動画/音声/ファイル)を取得 |
| **Limit** | メッセージクォータ制限を確認 |
| **LINE Bot Config** | Bot認証情報を保存(バックグラウンドノード) |

---

## 動作環境と要件

- **Node.js 22以上**: @line/bot-sdk v11 の要件(Node-REDの動作環境に準拠)
- **HTTPS必須**: 本番環境のwebhookエンドポイントには必要
- **LINE Developersアカウント**: LINE Bot作成に必要
- **依存関係**: @line/bot-sdk v11, body-parser, cors

---

## リンク

* [Node-RED Flows](https://flows.nodered.org/node/node-red-contrib-line-messaging-api)
* [Libraries.io](https://libraries.io/npm/node-red-contrib-line-messaging-api)
* [npm](https://www.npmjs.com/package/node-red-contrib-line-messaging-api)

---

## リリースノート

- 2026/12/11: v0.4.15 - @line/bot-sdk v11対応(legacy Client削除・引数スタイル変更対応・Node.js 22以上必須)、getMessageContentノード追加、WebhookノードにURLプレビュー&コピーボタン、PushノードにWebhook元送信者への自動送信オプション、configノードにLINE Developersコンソールリンク
- 2024/12/27: v0.4.3 - 多言語化（i18n）対応、LINE Notifyノード削除（API終了）、英語・日本語ドキュメント整備
- 2024/12/27: Loading / getProfile / configノードの追加
- 2023/12/11: Notify_newを追加。スタンプや画像も送れるように。
- 2021/8/1: Reply Messageが画像に対応（thanks [@ukkz](https://github.com/ukkz)）
- 2020/12/17: Bloadcast Messageに対応、Reply MessageがFlex Messageに対応（thanks [@gaomar](https://github.com/gaomar)）
- 2019/2/13: PUSH MessageとLINE Notify対応
- 2018/10/11: 基本的なリプライ機能で初回リリース

---

## コントリビューション・ライセンス

プルリクエストやバグレポートを歓迎します。  
このプロジェクトは[Apache 2.0 ライセンス](https://www.apache.org/licenses/LICENSE-2.0)の下で提供されています。

作成者・メンテナー: [n0bisuke](https://github.com/n0bisuke)

---