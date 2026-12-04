// event.json から src/index.html を生成するビルドスクリプト。
// 外部パッケージに依存しない(Node標準機能のみ)。
// 使い方: node build.js
'use strict';

const fs = require('fs');
const path = require('path');

const SRC_DIR = path.join(__dirname, 'src');
const CONFIG_PATH = path.join(SRC_DIR, 'event.json');
const OUTPUT_PATH = path.join(SRC_DIR, 'index.html');

function escapeHtml(value) {
	return String(value)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#039;');
}

// "YYYY-MM-DD HH:MM:SS" (日本時間として記述されている前提) を
// 訪問者のタイムゾーンに関係なく正しく比較できるよう +09:00 付きISO文字列に変換する
function toJstIso(dateTimeString) {
	return dateTimeString.replace(' ', 'T') + '+09:00';
}

// macOSのファイルシステム上では日本語ファイル名がNFD(濁点等が分解された形式)
// になるが、git は core.precomposeunicode により commit 時にNFC(合成形式)へ
// 変換して記録するため、GitHub Pages 等にデプロイされる実ファイル名は常にNFC。
// event.json の表記がNFDのままだとバイト単位で一致せず404になるため、
// パスは書き出す前にNFCへ揃える
function normalizePath(assetPath) {
	return assetPath.normalize('NFC');
}

// 開始・終了時刻が未定(空文字)のときは時刻部分を省く
function buildTimeRange(event, separator) {
	if (!event.openTime && !event.closeTime) {
		return '';
	}
	// 終了時刻が未定(開始時刻のみ)なら「13:30〜」の形にする
	if (!event.closeTime) {
		return `${separator}${event.openTime}〜`;
	}
	return `${separator}${event.openTime}-${event.closeTime}`;
}

function buildMarqueeText(event) {
	return `${event.date}(${event.dayOfWeek})${buildTimeRange(event, '_')}_${event.venue.name}`;
}

function buildMarquee(event) {
	const text = escapeHtml(buildMarqueeText(event));
	const items = new Array(5).fill(`<li class="scroll-infinity__item--text">${text}</li>`).join('\n\t\t\t\t\t\t');
	const list = `<ul class="scroll-infinity__list scroll-infinity__list--left">\n\t\t\t\t\t\t${items}\n\t\t\t\t\t</ul>`;
	return new Array(2).fill(list).join('\n\t\t\t\t\t');
}

function buildFontStylesheets(theme) {
	return theme.fonts.stylesheets
		.map((href) => `\t<link href="${escapeHtml(href)}" rel="stylesheet">`)
		.join('\n');
}

function buildThemeStyle(theme) {
	const colors = theme.colors;
	const stretch = Number(theme.textStretch) > 0 ? Number(theme.textStretch) : 1;
	return `\t<style>
		:root {
			--color-bg              : ${colors.background};
			--color-text            : ${colors.text};
			--color-accent          : ${colors.accent};
			--color-marquee-bg      : ${colors.marqueeBackground || colors.background};
			--color-marquee-text    : ${colors.marqueeText || colors.text};
			--font-body             : ${theme.fonts.body};
			--font-heading          : ${theme.fonts.heading};
			--font-performer-title  : ${theme.fonts.performerTitle};
			--text-stretch          : ${stretch};
		}
	</style>`;
}

function buildYoutubeIcon(live, assets) {
	if (!live.url) {
		return '';
	}
	// 配信中かどうかはビルド時ではなく閲覧者のブラウザで判定するため、
	// デフォルトは非表示にしておき main.js が live.start/end と現在時刻を比較して表示を切り替える
	return `\t\t<a href="${escapeHtml(live.url)}" class="youtubeIcon" style="display:none;">
			<img src="${escapeHtml(normalizePath(assets.youtubeIcon))}">
		</a>`;
}

function buildLiveScript(live) {
	// 配信時間が未定(start/end が空)の間はアイコンを出さない
	if (!live.url || !live.start || !live.end) {
		return '';
	}
	const data = {
		start: toJstIso(live.start),
		end: toJstIso(live.end),
	};
	return `\t<script>window.NXPC_LIVE = ${JSON.stringify(data)};</script>\n`;
}

function buildTimetable(assets) {
	if (!assets.timetable) {
		return '';
	}
	return `\t\t\t<div class="timetablearea">
				<div class="heading">
					time table
				</div>
				<div class="contents">
					<img src="${escapeHtml(normalizePath(assets.timetable))}" alt="タイムテーブル">
				</div>
			</div>`;
}

// 画像がまだ無い出演者は、画像と同じ大きさの「coming soon」枠を出す
function buildPerformerImages(images, guestLabel, placeholder) {
	const layoutClasses = ['onePieceImage', 'onePieceImage', 'twoPieceImage', 'threePieceImage'];
	const layoutClass = layoutClasses[Math.min(images.length, 3)];
	const isPlaceholder = images.length === 0;
	// class 属性を受け取って要素を返す関数の配列(位置揃え用の image クラスを付け分けるため)
	const items = isPlaceholder
		? [(cls) => `<span class="${cls}">${escapeHtml(placeholder.imageText || '')}</span>`]
		: images.slice(0, 3).map((src) => (cls) => `<img class="${cls}" src="${escapeHtml(normalizePath(src))}">`);
	const baseClass = isPlaceholder ? 'placeholder-image' : '';
	const imgs = items
		.map((item, index) => {
			const imgClass = `image${index + 1}`;
			if (!guestLabel) {
				return `\t\t\t\t\t\t\t${item([baseClass, imgClass].filter(Boolean).join(' '))}`;
			}
			// ゲストは画像を黒縁のフレームで囲み、ラベル(event.json の guestLabel)を付ける
			// (位置揃え用の image クラスは img ではなくフレーム側へ移す)
			return [
				`\t\t\t\t\t\t\t<span class="guestframe ${imgClass}">`,
				`\t\t\t\t\t\t\t\t${item(baseClass)}`,
				`\t\t\t\t\t\t\t\t<span class="guest-badge">${escapeHtml(guestLabel)}</span>`,
				`\t\t\t\t\t\t\t</span>`,
			].join('\n');
		})
		.join('\n');
	return `\t\t\t\t\t\t<div class="imagearea ${layoutClass}">\n${imgs}\n\t\t\t\t\t\t</div>`;
}

function buildTags(tags) {
	if (!tags || tags.length === 0) {
		return '';
	}
	const items = tags.map((tag) => `\t\t\t\t\t\t\t<span class="tag">${escapeHtml(tag)}</span>`).join('\n');
	return `\n\t\t\t\t\t\t<div class="tagarea">\n${items}\n\t\t\t\t\t\t</div>`;
}

function buildPerformer(performer, config) {
	const classes = ['content'];
	if (performer.guest) classes.push('guest');
	// 画像も紹介文もまだ無い枠(=出演者未定)は、チーム名を薄く表示する
	if ((!performer.images || performer.images.length === 0) && !performer.description) classes.push('is-placeholder');
	// ゲストのラベルは出演者ごとに guestLabel で上書きでき、無ければ全体の guestLabel を使う
	const guestLabel = performer.guest ? (performer.guestLabel || config.guestLabel || 'GUEST') : '';
	return `\t\t\t\t\t<div class="${classes.join(' ')}">
${buildPerformerImages(performer.images || [], guestLabel, config.performerPlaceholder || {})}
						<div class="title">
							${escapeHtml(performer.teamName)}
						</div>${buildTags(performer.tags)}${performer.description ? `
						<div class="text">
							${performer.description}
						</div>` : ''}
					</div>`;
}

function buildPerformers(config) {
	return config.performers.map((performer) => buildPerformer(performer, config)).join('\n');
}

// ---- ファーストビュー ----
// firstView.type が "poster" なら、触って遊べるインタラクティブポスター(src/poster/)を、
// "video" なら従来の背景動画を表示する

function buildPosterHead(firstView) {
	if (firstView.type !== 'poster') {
		return '';
	}
	const poster = firstView.poster;
	const importMap = { imports: { three: poster.threeModule } };
	const config = { ledText: poster.ledText || '' };
	return `\t<script type="importmap">${JSON.stringify(importMap)}</script>
	<script>window.NXPC_POSTER = ${JSON.stringify(config)};</script>
`;
}

function buildFirstViewBackground(firstView) {
	if (firstView.type === 'poster') {
		const poster = firstView.poster;
		const buttons = poster.buttons || {};
		return `\t\t\t<div class="poster_bg">
				<h1 class="sr">${escapeHtml(poster.title || '')}</h1>
				<canvas id="stage" aria-label="ケーブルを引っ張ったり丸めたり、挿し替えたりできるインタラクティブなポスター"></canvas>
				<img id="posterFallback" src="${escapeHtml(normalizePath(poster.fallbackImage))}" alt="${escapeHtml(poster.title || '')}">
			</div>
			<div id="posterTools">
				<button id="shuffle" type="button">${escapeHtml(buttons.shuffle || 'shuffle')}</button>
				<button id="reset" type="button">${escapeHtml(buttons.reset || 'reset')}</button>
			</div>`;
	}
	const videos = firstView.videos;
	return `\t\t\t<div class="video_bg">
				<div class="video prev">
					<video src="${escapeHtml(normalizePath(videos.pcFirst))}" autoplay muted loop playsinline class="pc_only"></video>
				</div>
				<div class="video next">
					<video src="${escapeHtml(normalizePath(videos.pcSecond))}" autoplay muted loop playsinline class="pc_only"></video>
				</div>
				<div class="video prev">
					<video src="${escapeHtml(normalizePath(videos.sp))}" autoplay muted loop playsinline class="sp_only"></video>
				</div>
			</div>`;
}

function buildPosterScript(firstView) {
	if (firstView.type !== 'poster') {
		return '';
	}
	return `\t<script type="module" src="${escapeHtml(normalizePath(firstView.poster.script))}"></script>\n`;
}

function render(config) {
	const { event, live, theme, assets, credits, firstView } = config;

	const aboutHtml = event.about.join('<br>');
	const creditsHtml = credits.map(escapeHtml).join('<br>');
	const addressLinesSpHtml = event.venue.addressLinesSp.map(escapeHtml).join('<br>');

	return `<!DOCTYPE html>
<html lang="ja">
<head>
	<meta charset="UTF-8">
	<meta http-equiv="X-UA-Compatible" content="IE=edge">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">

	<title>${escapeHtml(event.title)}</title>

	<link rel="stylesheet" href="css/reset.css">
	<link rel="stylesheet" href="bootstrap/css/bootstrap.min.css">
	<link rel="stylesheet" href="style.css">
	<link href="https://use.fontawesome.com/releases/v5.6.1/css/all.css" rel="stylesheet">
	<link rel="preconnect" href="https://fonts.googleapis.com">
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${buildFontStylesheets(theme)}

${buildThemeStyle(theme)}
${buildLiveScript(live)}${buildPosterHead(firstView)}</head>

<body class="firstview-${escapeHtml(firstView.type)}">
	<div id="header">
${buildYoutubeIcon(live, assets)}

		<div class="datearea">
			<div class="scroll-infinity">
				<div class="scroll-infinity__wrap">
					${buildMarquee(event)}
				</div>
			</div>
		</div>
		<div id="firstView">
${buildFirstViewBackground(firstView)}

			<div class="scrollarea ready">
					<span class="blink">Loading...</span>
				</div>
		</div>
	</div>
    <div id="main">
		<div class="innerarea d-none">
			<div class="infoarea">
				<div class="heading">
					info
				</div>
				<div class="contents">
					<div class="title">
						Date
					</div>
					<div class="text">
						{ ${escapeHtml(event.date)} (${escapeHtml(event.dayOfWeek)})${escapeHtml(buildTimeRange(event, ' _ '))} }
					</div>
					<div class="title">
						Venue
					</div>
					<div class="text pc_only">
						{ ${escapeHtml(event.venue.name)}_${escapeHtml(event.venue.address)} }
					</div>
					<div class="text sp_only">
						{ ${addressLinesSpHtml} }
					</div>
				</div>
				<div class="contents">
					<div class="title">
						About NxPC
					</div>
					<div class="text mb-0">
					${aboutHtml}
					</div>
				</div>
			</div>

${buildTimetable(assets)}

			<div class="performersarea">
				<div class="heading">
					Performer
				</div>

				<div class="performers">
${buildPerformers(config)}
				</div>
			</div>
			<div id="footer">
			${creditsHtml}
			</div>
		</div>
    </div>


	<script src="jquery-2.1.3.min.js"></script>
	<script src="bootstrap/js/bootstrap.min.js"></script>
	<script src="main.js"></script>
${buildPosterScript(firstView)}
</body>
</html>
`;
}

function build() {
	const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
	const html = render(config);
	fs.writeFileSync(OUTPUT_PATH, html);
	console.log(`Generated ${path.relative(__dirname, OUTPUT_PATH)}`);
}

if (require.main === module) {
	build();
}

module.exports = { build };
