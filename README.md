# NxPC.Live イベントWebページ(vol.80)

NxPC.Live vol.80「まるめる ひっぱる」(2026.12.5 / ソフトピアジャパン センタービル ギャラリー2)のWebページです。
ファーストビューには、触って遊べるインタラクティブポスター
([magurokani/marumeru-hipparu](https://github.com/magurokani/marumeru-hipparu))を組み込んでいます。

IAMAS NxPC.Lab のライブイベント用Webページのテンプレートです。
サーバー側でPHPなどが動かない静的ホスティングでも公開できるよう、**すべて静的HTML** で構成されています。
イベントごとに変わる内容はすべて **`src/event.json`** に集約されているので、
次回以降のイベントでは基本的に **event.json とアセットファイルの差し替え + ビルドコマンド1回** で更新できます。

## 更新手順(次のイベントを作るとき)

1. `src/event.json` を新しいイベントの内容に書き換える
2. `src/assets/` 内の画像・動画ファイルを差し替える(パスを event.json に合わせる)
3. デザイン(色・フォント)を変える場合も event.json の `theme` を編集するだけでOK
4. 以下のコマンドで `src/index.html` を再生成する

	```sh
	node build.js
	```

5. `src/index.html` を含めて `src/` 以下をコミット・デプロイする

`src/index.html` は event.json から自動生成される**ビルド成果物**です。手で直接編集しても、次に
`node build.js` を実行したときに上書きされて消えてしまうので、内容を変えたいときは必ず
`event.json`(内容)か `build.js`(HTML構造そのもの)を編集してください。

HTML構造や SCSS を触る必要があるのは、レイアウトそのものを変えたいときだけです
(`build.js` がHTML生成ロジックを持っています)。

## event.json の構成

```jsonc
{
    "event": {
        "title": "NxPC.Live vol.78",        // ページタイトル(ブラウザのタブ表示)
        "date": "2026.6.19",                 // 開催日
        "dayOfWeek": "Fri",                  // 曜日
        "openTime": "18:00",                 // 開始時刻(未定なら "" にすると時刻表示を省略)
        "closeTime": "21:00",                // 終了時刻
        "venue": {
            "name": "IAMAS GALLERY 1",       // 会場名
            "address": "……",                 // PC表示用の住所(1行)
            "addressLinesSp": ["…", "…"]     // スマホ表示用の住所(配列の要素ごとに改行)
        },
        "about": ["段落1", "段落2"]           // About NxPC の本文(要素ごとに改行)
    },

    // ヘッダー上部の流れるテキストは date / dayOfWeek / openTime / closeTime / venue.name
    // から「2026.6.19(Fri)_18:00-21:00_IAMAS GALLERY 1」の形式で自動生成されます

    "live": {
        "url": "https://www.youtube.com/@nxpclab",  // 配信URL(空文字にするとアイコン非表示)
        "start": "2026-06-19 18:00:00",             // この時刻から
        "end": "2026-06-19 21:00:00"                //   この時刻までYouTubeアイコンを表示(どちらかが "" ならアイコンは出ない)
    },

    "theme": {
        "colors": {
            "background": "#0A0A0A",    // ページ背景色
            "text": "#FFFFFF",          // 基本テキスト色
            "accent": "#0000FF",        // アクセント色
            "marqueeBackground": "#111111", // 上部の流れる帯の背景色(省略時は background)
            "marqueeText": "#F2EFE6"        // 上部の流れる帯の文字色(省略時は text)
        },
        "fonts": {
            "stylesheets": ["…"],                          // 読み込むWebフォントのURL(Google Fonts / Adobe Fonts)
            "body": "'平成丸ゴシック Std W4', sans-serif",   // 本文フォント(段落テキスト)
            "heading": "'平成丸ゴシック Std W6', sans-serif", // 見出し・ラベル・帯・Scrollフォント
            "performerTitle": "'平成丸ゴシック Std W6', sans-serif" // 出演チーム名のフォント
        },
        "textStretch": 1                // 見出し・本文の横方向の引き伸ばし倍率(vol.79 は 1.5)
    },

    "firstView": {
        "type": "poster",               // "poster" = インタラクティブポスター / "video" = 背景動画(vol.79 まで)
        "poster": {
            "script": "./poster/main.js",                  // ポスター本体(Three.js)
            "threeModule": "https://cdn.jsdelivr.net/…",   // 読み込む Three.js(CDN)
            "fallbackImage": "./poster/assets/poster.jpg", // WebGL が使えない環境で代わりに出す画像
            "title": "まるめる ひっぱる",                    // 読み上げ用の見出し・代替テキスト
            "ledText": "NxPC.Live vol.80　…",              // ポスター下部の LED 掲示板に流す文字
            "buttons": { "shuffle": "シャッフル", "reset": "もとにもどす" } // 右上のボタンの文言
        },
        "videos": {                     // type が "video" のときだけ使う
            "pcFirst": "…",    // PC用背景動画(ファーストビュー)
            "pcSecond": "…",   // PC用背景動画(スクロール後にクロスフェード)
            "sp": "…"          // スマホ用背景動画
        }
    },

    "assets": {
        "timetable": "…",      // タイムテーブル画像(空文字にするとセクションごと非表示)
        "youtubeIcon": "…"     // 配信中に表示するYouTubeアイコン画像
    },

    "guestLabel": "GUEST from OMMF",   // ゲストのラベルの文言(出演者ごとに guestLabel で上書きも可)
    "performerPlaceholder": {
        "imageText": "coming soon"     // 画像がまだ無い出演者の枠に出す文字
    },

    "credits": ["visual design: …", "web: …"],  // フッター(要素ごとに改行)

    "performers": [
        {
            "teamName": "チーム名",
            "description": "紹介文(<br>で改行できます)",
            "tags": ["Live Coding", "Audio Visual"],   // タグ(チーム名の下にチップ表示。不要なら [] )
            "guest": true,                             // 任意。ゲスト枠の演出(黒縁＋ラベル)を付ける
            "images": [
                "./assets/images/performer1.png"       // 0〜3枚。0枚(素材待ち)なら「coming soon」枠を表示
            ]
        }
    ]
}
```

### 出演チームについて

- `images` は **0〜3枚** に対応。1枚=中央、2枚=左右、3枚=左中右の段違いレイアウトに自動で切り替わります(4枚以上入れても先頭3枚のみ使われます)
- `images` を空配列 `[]` にすると、画像の位置に点線の「coming soon」枠が出ます(素材待ちの出演者用)。
  さらに `description` も空なら、チーム名が薄く表示されます(出演者未定の枠用)
- 画像ファイル名は **半角英数字** にしてください(日本語や記号のファイル名は、サーバーにアップしたときに404になることがあります)
- `description` にはHTMLがそのまま入るので `<br>` で改行できます。空文字なら紹介文の欄は出ません
- `tags` は任意。空配列 `[]` ならタグ欄自体が表示されません
- `guest` は任意。`true` にすると、画像が黒縁で囲まれ、左上に `guestLabel` の文言(既定は「GUEST from OMMF」)が付きます

### インタラクティブポスターについて(vol.80〜)

- 本体は `src/poster/main.js`(Three.js)。元のリポジトリ
  [magurokani/marumeru-hipparu](https://github.com/magurokani/marumeru-hipparu)(commit 43612ab)を取り込み、
  サイトに埋め込むための最小限の変更だけを加えています(変更点はファイル冒頭のコメント参照)
- ポスターは画面に固定され、その上を情報パネルがスクロールしていきます(vol.79 までの背景動画と同じ構造)。
  パネルの左右の余白からもポスターを触れます
- スマホでは、ケーブル・プラグ・ノブに触れたときだけポスターの操作になり、
  何もない所やタイトル文字の上の縦スワイプはページのスクロールになります
- 右上の「シャッフル」「もとにもどす」ボタンは、ファーストビューを過ぎると自動で隠れます
- ケーブルの形・色などを調整したいときは `src/poster/main.js` の定数を編集します
  (どこを触ればよいかは元リポジトリの README の「よく調整しそうな場所」を参照)

### デザインについて(vol.80)

- 色: 背景グレー `#CBCBCB`・文字 `#111111`(キービジュアルに合わせた配色)
- フォント: 見出し・チーム名は LED 掲示板に合わせて `DotGothic16`、本文は平成丸ゴシック(未配信の環境では Zen Maru Gothic)
- 文字の横方向の引き伸ばしはなし(`theme.textStretch: 1`)

### デザインについて(vol.79)

- **フォント**: 平成丸ゴシック Std(見出し・タイトル類は W6、本文は W4)を指定していますが、
  これは有料フォントのため配信環境(Adobe Fonts 等のWebフォントキット)が別途必要です。
  未配信の環境では自動的に `Zen Maru Gothic`(Google Fonts, 無料)にフォールバックします。
  配信の目処が立ったら `theme.fonts.stylesheets` にそのキットのURLを追加してください。
- キービジュアルに合わせ、見出し・タイトル・本文は横方向に **150%** ストレッチされています
  (`scss/style.scss` の `.heading, .title, .text` ルール)。
- info・timetable・performer を囲むパネルは「Liquid Glass」風(無色の磨りガラス・背景がうっすら透ける)で、
  パネル内の文字は黒になっています。
- ファーストビューのタイトルロゴ(Lottieアニメーション)は vol.79 で廃止しました。
  代わりに背景動画自体がキービジュアルとして機能します。

## 開発環境

このサイトは完全に静的なHTML/CSS/JSです。サーバー側でPHPなどを動かす必要はありません。

- **`build.js`**: `src/event.json` を読み込んで `src/index.html` を生成する、Node標準機能のみで書かれたビルドスクリプト
- **`scss/style.scss`**: CSSのソース。テーマの色・フォントは CSS変数(`--color-accent` など)経由で
  event.json から `<style>` タグに注入されるため、**色やフォントを変えるだけなら SCSS の再ビルドは不要**です

event.json を編集したら:

```sh
node build.js
```

SCSS(レイアウトそのもの)を変更した場合は、上記に加えて:

```sh
npx sass scss/style.scss src/style.css --style=compressed --no-source-map
# または gulp (gulpfile.js) で `node build.js` 相当も含めてまとめて実行可能
```

ローカル確認(静的ファイルサーバーで十分です):

```sh
python3 -m http.server 8079 --directory src
```

## 配信中アイコンの表示について

配信中だけ表示されるYouTubeアイコンは、以前はサーバー側(PHP)で現在時刻を判定していましたが、
静的サイト化に伴い `src/main.js` が閲覧者のブラウザで `event.json` の `live.start`/`live.end`
(日本時間として解釈)と現在時刻を比較して表示を切り替えます。

## デプロイ

main ブランチへの push で GitHub Actions(`.github/workflows/deploy.yaml`)が
`node build.js` で `index.html` を再生成したうえで、`src/` 以下をサーバーへ rsync します。
デプロイ先パス(`NxPC80`)は回ごとに workflows 内の指定を変更してください。
サーバー接続用の Secrets(`SSH_HOST` など)がリポジトリに登録されていない場合、rsync の手順は自動で飛ばされます。

GitHub Pages(`.github/workflows/pages.yaml`)にも同時に公開されます。
