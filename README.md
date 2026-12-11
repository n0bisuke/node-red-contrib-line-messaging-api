# node-red-contrib-line-messaging-api

[日本語版はこちら (Japanese version)](README.ja.md)

[Node-RED](http://nodered.org) nodes for LINE Messaging API integration.  
Build LINE Bots easily with Node-RED's visual programming interface.

---

## About this project

This package provides Node-RED nodes for integrating with LINE Messaging API, allowing you to create LINE Bots using Node-RED's visual flow editor. Create webhooks, send messages, and handle LINE Bot events with simple drag-and-drop nodes.

---

## Install

Run the following command in the root directory of your Node-RED install:

```sh
npm install node-red-contrib-line-messaging-api
```

Or using Node-RED's Palette Manager:

1. Go to the Node-RED menu
2. Select "Manage palette"
3. Click the "Install" tab
4. Search for "line-messaging-api"
5. Click install

---

## Configuration

### LINE Bot Config Node

The configuration node stores your LINE Bot credentials (Channel Secret and Channel Access Token). This background node isn't displayed in the editor but is accessible through the settings UI of Reply and Push nodes.

> ![](https://i.gyazo.com/1443049286c39432bcf08647dcbff893.gif)

Created LINE Bot configurations can be shared across multiple Reply and Push nodes.

---

## Available APIs and Usage

### Webhook & Reply Message

1. Place a Webhook node and double-click to configure it. Set the `/path` and register the Webhook URL (your hostname + path) in the LINE Developers console for your Messaging API.
2. Place a ReplyMessage node and configure the channel secret and access token.
3. Connect the Webhook node to the ReplyMessage node to create an echo bot that responds to LINE messages.
   [![Image from Gyazo](https://i.gyazo.com/7da2dbecfc69515edf852cf7a26d9196.gif)](https://gyazo.com/7da2dbecfc69515edf852cf7a26d9196)
4. Process `msg.payload` between the Webhook and ReplyMessage nodes to send various message types. Use plain text strings for text messages, or [LINE-defined message objects](https://developers.line.biz/en/reference/messaging-api/#message-objects) for rich messages.

### Push Message

Send push messages by setting text in `msg.payload` to send text messages.

> ![](https://i.gyazo.com/1562a3e4539469515c798d9e3c50d052.gif)

#### Text Message v2 with User Mentions

Send push messages with user mentions using Text Message v2 by setting `msg.payload` with `{placeholder}` text and configuring `msg.substitution`.

- msg.payload: `Welcome, {user1}! {laugh}\n{everyone} There is a newcomer!`
- msg.substitution: 

```json
{"user1": {"type": "mention", "mentionee": {"type": "user", "userId": "Uxxxxxxxxxxxx"}},"laugh": {"type": "emoji","productId": "670e0cce840a8236ddd4ee4c","emojiId": "002"},"everyone": {"type": "mention","mentionee": {"type": "all"}}}
```

> ![](https://i.gyazo.com/3fa696275f53251bf99e7a1354183d72.png)

#### Custom Messages

Send custom messages by setting arrays or [message objects](https://developers.line.biz/en/reference/messaging-api/#message-objects) in `msg.payload`.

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

#### Auto send to the webhook source (autoTarget)

Enable the "Auto send to the webhook source" checkbox on a Push node. When neither `msg.targetId` nor the node's User ID / Group ID is set, the message is sent to the user (or group ID in group chats) from `msg.line.event.source`. Simply wiring Webhook → Push gives you "reply to the sender" (default is OFF / opt-in).

### Customize message icon and display name (sender)

Adding `sender` to a message object lets a sent message bubble use a custom name and icon (works with reply / push / multicast / narrowcast / broadcast).

```js
msg.payload = {
    type: "text",
    text: "Hello, I am Cony!!",
    sender: {
        name: "Cony",
        iconUrl: "https://example.com/cony.png"
    }
};
```

The display becomes `Cony from 'account name'` to avoid impersonation. The icon and name on the chat list / friends list (the Official Account itself) are not changed — changing the bot's own icon must be done in LINE Official Account Manager, not via API.

> https://developers.line.biz/en/docs/messaging-api/icon-nickname-switch/

### Broadcast Message

Send messages to all bot friends.

> ![](https://i.gyazo.com/ef7c655a74e85e23db5ee156e5490e15.png)

### Loading

Display loading indicators to users.

> ![](https://i.gyazo.com/355a5f5cca896740eaa50a7b9d76a8fc.gif)
> https://developers.line.biz/en/reference/messaging-api/#display-a-loading-indicator

### Get Profile

Retrieve user profile information.
https://developers.line.biz/en/reference/messaging-api/#get-profile

### Get Bot Info

Retrieve bot information.
https://developers.line.biz/en/reference/messaging-api/#get-bot-info

### markAsRead

Marks messages sent by the user as read, using `msg.line.event.message.markAsReadToken`.
https://developers.line.biz/en/reference/messaging-api/#mark-as-read

### getMessageContent

Retrieves the binary content (image, video, audio, file) a user sent to your bot, from `api-data.line.me`.

- Input: `msg.line.event.message.id` (Webhook node, new spec) → `msg.messageId` → string `msg.payload` (checked in this order)
- Output type selectable in the node settings:
  - **Buffer (default)**: `msg.payload` holds the binary — e.g. feed the `image` output node directly
  - **Base64**: `msg.payload` holds the base64 string (the original Buffer is also available as `msg.line.buffer`)
  - **File**: writes to the configured path (or the OS temp dir) and sets `msg.payload` to the written path. Directory paths get the file name auto-completed
- Routing attributes are namespaced under `msg.line`: `msg.line.filetype` (`image` / `video` / `audio` / `file`), `msg.line.fileSize`, `msg.line.contentType`, `msg.line.fileName`
- Use a standard Switch node on `msg.line.filetype` to route by media type
- Message types without content (text / sticker / location, etc.) return a clear error instead of a meaningless API call

```sh
# Example: Webhook → getMessageContent → switch (msg.line.filetype)
#     ├ image → display / send to external API
#     ├ video → video processing
#     ├ audio → audio processing
#     └ file  → save to disk
```

https://developers.line.biz/en/reference/messaging-api/#get-content

---

## msg.line namespace reference

All package-specific metadata set by these nodes is stored under `msg.line` to avoid conflicts with other nodes. Only `msg.payload` and `msg.filename` (standard conventions, used e.g. by the core file nodes) stay top-level.

| Property | Set by | Contents |
|---|---|---|
| `msg.line.event` | Webhook | The individual LINE webhook event object (new spec) |
| `msg.line.destination` | Webhook | The channel ID the message was sent to |
| `msg.line.events` | Webhook | The raw array of all received events |
| `msg.line.filetype` | getMessageContent | Content type: `image` / `video` / `audio` / `file` (from the LINE event if available, else guessed from Content-Type) |
| `msg.line.fileSize` | getMessageContent | Size in bytes |
| `msg.line.contentType` | getMessageContent | Response Content-Type |
| `msg.line.fileName` | getMessageContent | File name after extension completion (same as `msg.filename`) |
| `msg.line.filePath` | getMessageContent | **Only in File output mode**: the path the content was written to |
| `msg.line.buffer` | getMessageContent | The original binary Buffer (available in **all** output modes — use it downstream even when saving to a file) |
| `msg.line.markAsReadError` | markAsRead | Error info if marking-as-read failed (the flow continues) |
| `msg.line.response` | send nodes (reply / push) | The LINE response body (`{}` on success) |
| `msg.line.sentTo` | push | The ID actually used as the send target (including auto-resolved ones) |
| `msg.line.event.message.markAsReadToken` | Webhook | Read token used by the markAsRead node |

New nodes and features follow the same pattern (package-specific properties go under `msg.line.*`).

---

## Node Types

| Node Type | Description |
|-----------|-------------|
| **Webhook** | Receives webhooks from LINE platform |
| **Reply Message** | Sends reply messages using reply tokens |
| **Push Message** | Sends push messages to specific users |
| **Broadcast Message** | Sends messages to all bot friends |
| **Loading** | Displays loading indicators |
| **Get Profile** | Retrieves user profile information |
| **Get Bot Info** | Retrieves bot information |
| **Mark As Read** | Marks users' messages as read |
| **Get Message Content** | Retrieves media content (image/video/audio/file) sent by users |
| **Limit** | Checks message quota limits |
| **LINE Bot Config** | Stores bot credentials (background node) |

---

## Requirements

- **Node.js 22 or later**: required by @line/bot-sdk v11 (same requirement as your Node-RED runtime)
- **HTTPS Required**: For production webhook endpoints
- **LINE Developers Account**: Required for creating LINE Bots
- **Dependencies**: @line/bot-sdk v11, body-parser, cors

---

## Links

* [Node-RED Flows](https://flows.nodered.org/node/node-red-contrib-line-messaging-api)
* [Libraries.io](https://libraries.io/npm/node-red-contrib-line-messaging-api)
* [npm](https://www.npmjs.com/package/node-red-contrib-line-messaging-api)

---

## Release Notes

- 2026/12/11: v0.4.15 - Migrated to @line/bot-sdk v11 (legacy Client removed, new argument style, Node.js 22+ required), added getMessageContent node, Webhook node URL preview & copy button, Push node auto-send-to-webhook-source option, LINE Developers Console link in the config node
- 2024/12/27: v0.4.3 - Added internationalization (i18n) support, removed LINE Notify nodes (API discontinued), updated documentation with English/Japanese versions
- 2024/12/27: Added Loading, getProfile, and config nodes
- 2023/12/11: Added Notify_new with sticker and image support
- 2021/8/1: Reply Message now supports images (thanks [@ukkz](https://github.com/ukkz))
- 2020/12/17: Added Broadcast Message support, Reply Message supports Flex Messages (thanks [@gaomar](https://github.com/gaomar))
- 2019/2/13: Added PUSH Message and LINE Notify support
- 2018/10/11: Initial release with basic reply functionality

---

## Contributing & License

Pull requests and bug reports are welcome.  
This project is licensed under the [Apache 2.0 license](https://www.apache.org/licenses/LICENSE-2.0).

Created and maintained by [n0bisuke](https://github.com/n0bisuke).

---