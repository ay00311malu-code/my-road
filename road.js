
// ==============================
// Canvasの準備
// ==============================

const canvas = document.getElementById("roadCanvas");
const ctx = canvas.getContext("2d");

const pastRoad = document.getElementById("pastRoad");
const latestRoad = document.getElementById("latestRoad");
const roadMessage = document.getElementById("roadMessage");

const ROAD_WIDTH = 360;
const ROAD_HEIGHT = 380;
const ROAD_STEP = 32;
const ROAD_WINDOW = 10;

let viewEnd = ROAD_WINDOW;
let cameraOffset = 0;

let displayedCount = totalCompleted;
let animationTarget = totalCompleted;
let animationId = null;

// ==============================
// 景色を固定するための疑似乱数
// ==============================

function landscapeRandom(n, seed) {
    const value = Math.sin(
        n * 127.1 + seed * 311.7
    ) * 43758.5453;

    return value - Math.floor(value);
}

// ==============================
// 道の曲がり方
// ==============================

function roadX(step) {
    return 180
        + Math.sin(step * 0.37) * 44
        + Math.sin(step * 0.83) * 18;
}

function roadY(step) {
    return 28 + (viewEnd - step) * ROAD_STEP
        + cameraOffset;
}

// ==============================
// 円を描く
// ==============================

function drawCircle(x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
}

// ==============================
// 草原を描く
// ==============================

function drawGrass() {

    ctx.fillStyle = "#b7d39a";

    ctx.fillRect(
        0, 0, ROAD_WIDTH, ROAD_HEIGHT
    );

    for (let row = viewEnd - ROAD_WINDOW - 2;
         row <= viewEnd + 2;
         row++) {

        for (let i = 0; i < 18; i++) {

            const x = landscapeRandom(row, i) * ROAD_WIDTH;

            const y = roadY(row)
                + landscapeRandom(row, i + 30) * 32;

            const size = 3 + landscapeRandom(row, i + 60) * 7;

            drawCircle(
                x, y, size,
                i % 2 === 0 ? "#c5dca7" : "#a9c98b"
            );
        }
    }
}

// ==============================
// 木を描く
// ==============================

function drawTree(x, y, size) {

    // 木の影
    ctx.fillStyle = "rgba(52, 88, 45, 0.18)";

    ctx.beginPath();
    ctx.ellipse(
        x + 5, y + 8,
        size * 1.05, size * 0.65,
        0, 0, Math.PI * 2
    );
    ctx.fill();

    // 木の幹
    ctx.fillStyle = "#927653";
    ctx.fillRect(x - 3, y, 6, size);

    // 葉
    drawCircle(x, y, size, "#527e49");

    drawCircle(
        x - size * 0.4,
        y - size * 0.3,
        size * 0.68,
        "#79a663"
    );

    drawCircle(
        x + size * 0.35,
        y - size * 0.35,
        size * 0.55,
        "#93ba75"
    );

    drawCircle(
        x - size * 0.35,
        y - size * 0.55,
        size * 0.3,
        "#b1cf90"
    );
}

// ==============================
// 花を描く
// ==============================

function drawFlower(x, y, color) {

    for (let i = 0; i < 5; i++) {

        const angle = i * Math.PI * 2 / 5;

        drawCircle(
            x + Math.cos(angle) * 2.5,
            y + Math.sin(angle) * 2.5,
            2.3,
            color
        );
    }

    drawCircle(x, y, 1.8, "#e3ba53");
}

// ==============================
// 池を描く
// ==============================

function drawPond(x, y) {

    // 池の周りの地面
    ctx.beginPath();
    ctx.ellipse(
        x, y, 36, 25,
        0.2, 0, Math.PI * 2
    );
    ctx.fillStyle = "#dddab0";
    ctx.fill();

    // 水
    ctx.beginPath();
    ctx.ellipse(
        x, y, 30, 20,
        0.2, 0, Math.PI * 2
    );
    ctx.fillStyle = "#83c6cc";
    ctx.fill();

    // 水面の反射
    ctx.strokeStyle = "#b9e0df";
    ctx.lineWidth = 2;

    for (let i = 0; i < 3; i++) {

        ctx.beginPath();

        ctx.moveTo(x - 14 + i * 4, y - 7 + i * 6);
        ctx.lineTo(x + 8 + i * 4, y - 7 + i * 6);

        ctx.stroke();
    }
}

// ==============================
// 周囲の景色を描く
// ==============================

function drawLandscape() {

    const flowerColors = [
        "#fff5d9",
        "#edaebd",
        "#f5d573",
        "#ded0ef"
    ];

    for (let row = viewEnd - ROAD_WINDOW - 2;
         row <= viewEnd + 2;
         row++) {

        const y = roadY(row);

        const leftX =
            26 + landscapeRandom(row, 1) * 48;

        const rightX =
            285 + landscapeRandom(row, 2) * 48;

        // 一定の間隔で池を配置
        if (row % 9 === 4) {

            drawPond(55, y);

        } else {

            drawTree(
                leftX,
                y,
                9 + landscapeRandom(row, 3) * 8
            );
        }

        drawTree(
            rightX,
            y + 8,
            9 + landscapeRandom(row, 4) * 8
        );

        // 道の周りに花を配置
        for (let i = 0; i < 6; i++) {

            const x = i % 2 === 0
                ? 78 + landscapeRandom(row, i + 10) * 24
                : 258 + landscapeRandom(row, i + 10) * 24;

            const flowerY = y
                + landscapeRandom(row, i + 20) * 25;

            drawFlower(
                x,
                flowerY,
                flowerColors[i % flowerColors.length]
            );
        }
    }
}

// ==============================
// 達成数に応じて道を描く
// ==============================

function drawRoad(count) {

    const start = Math.max(
        0, viewEnd - ROAD_WINDOW - 2
    );

    const end = Math.min(
        count, viewEnd + 2
    );

    if (end <= start) {
        return;
    }

    ctx.beginPath();

    ctx.moveTo(roadX(start), roadY(start));

    // 曲線を細かい点でつなぐ
    for (let i = start * 10;
         i <= end * 10;
         i++) {

        const step = i / 10;

        ctx.lineTo(
            roadX(step),
            roadY(step)
        );
    }
    ctx.lineTo(roadX(end), roadY(end));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 道の外側
    ctx.strokeStyle = "#97ae7b";
    ctx.lineWidth = 32;
    ctx.stroke();

    // 道の縁
    ctx.strokeStyle = "#e3d8b4";
    ctx.lineWidth = 26;
    ctx.stroke();

    // 道の本体
    ctx.strokeStyle = "#858981";
    ctx.lineWidth = 19;
    ctx.stroke();

    // 道の中央線
    ctx.strokeStyle = "#f7f0d8";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
}

// ==============================
// 現在地を描く
// ==============================

function drawCurrentPosition(count) {

    const x = roadX(count);
    const y = roadY(count);

    if (y < 0 || y > ROAD_HEIGHT) {
        return;
    }

    drawCircle(x + 2, y + 4, 12, "rgba(0,0,0,0.13)");
    drawCircle(x, y, 11, "#ffffff");
    drawCircle(x, y, 8, "#527b60");
    drawCircle(x, y, 3.5, "#ffffff");
}

// ==============================
// 景色全体を表示する
// ==============================

function renderRoad(count, follow = true) {

    if (follow) {
        viewEnd = Math.max(ROAD_WINDOW, count);
    }

    // 高解像度で描画
    ctx.setTransform(2, 0, 0, 2, 0, 0);

    ctx.clearRect(
        0, 0, ROAD_WIDTH, ROAD_HEIGHT
    );

    drawTerrain();
    drawNewLandscape();
    drawRoad(count);
    drawCurrentPosition(count);

    pastRoad.disabled = viewEnd <= ROAD_WINDOW;

    latestRoad.disabled =
        viewEnd >= Math.max(ROAD_WINDOW, count);

    if (count === 0) {

        roadMessage.textContent =
            "ここからあなたの道が始まる";

    } else {

        roadMessage.textContent =
    getArea(count).name +
    " ｜ これまでに " + count + " 歩";
    }

    canvas.setAttribute(
        "aria-label",
        "累計" + count + "歩の道と景色"
    );
}

// ==============================
// 過去の道を見る
// ==============================

pastRoad.addEventListener("click", function () {

    viewEnd = Math.max(
        ROAD_WINDOW, viewEnd - 8
    );

    renderRoad(totalCompleted, false);
});

// ==============================
// 現在地の方向へ進む
// ==============================

latestRoad.addEventListener("click", function () {

    viewEnd = Math.min(
        Math.max(ROAD_WINDOW, totalCompleted),
        viewEnd + 8
    );

    renderRoad(totalCompleted, false);
});

// 初回の描画
renderRoad(totalCompleted);

// ==============================
// エリアの設定
// ==============================

function getArea(step) {

    const areas = [
        {
            name: "草原・花畑",
            grass: "#b9d89b",
            leaf: "#79a45f",
            light: "#b9d28e"
        },
        {
            name: "森林",
            grass: "#89b080",
            leaf: "#426e4e",
            light: "#86b278"
        },
        {
            name: "桜並木",
            grass: "#c8dcad",
            leaf: "#d98fa8",
            light: "#f8d0df"
        },
        {
            name: "海岸",
            grass: "#cbdba7",
            leaf: "#659b75",
            light: "#acd4a0"
        }
    ];

    const index = Math.floor(
        Math.max(0, step) / 20
    ) % areas.length;

    return areas[index];
}

// ==============================
// 地面を描く
// ==============================

function drawTerrain() {

    for (let row = viewEnd - ROAD_WINDOW - 3;
         row <= viewEnd + 2;
         row++) {

        const y = roadY(row);

        const current = getArea(row);
        const next = getArea(row + 1);

        const gradient = ctx.createLinearGradient(
            0, y - ROAD_STEP, 0, y
        );

        gradient.addColorStop(0, next.grass);
        gradient.addColorStop(1, current.grass);

        ctx.fillStyle = gradient;

        ctx.fillRect(
            0,
            y - ROAD_STEP,
            ROAD_WIDTH,
            ROAD_STEP + 0.5
        );

        // 草の細かな模様
        for (let i = 0; i < 35; i++) {

            const x =
                landscapeRandom(row, i + 100) * ROAD_WIDTH;

            const gy = y -
                landscapeRandom(row, i + 200) * ROAD_STEP;

            ctx.fillStyle = i % 2 === 0
                ? "rgba(255,255,210,0.18)"
                : "rgba(50,100,50,0.10)";

            ctx.beginPath();
            ctx.ellipse(x, gy, 4, 2, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// ==============================
// 海岸線を計算する
// ==============================

function coastEdge(step) {

    const phase = Math.max(0, step) % 80 - 60;

    if (phase < 0 || phase >= 20) {
        return ROAD_WIDTH;
    }

    const amount = Math.min(
        1, phase / 3, (20 - phase) / 3
    );

    return ROAD_WIDTH - amount * (
        83 + Math.sin(step * 0.65) * 9
    );
}

// ==============================
// 海岸と海を描く
// ==============================

function drawCoast(row) {

    const y = roadY(row);

    const bottom = coastEdge(row);
    const middle = coastEdge(row + 0.5);
    const top = coastEdge(row + 1);

    // 砂浜
    ctx.fillStyle = "#f0dfb5";
    ctx.beginPath();
    ctx.moveTo(bottom, y);
    ctx.lineTo(middle, y - ROAD_STEP / 2);
    ctx.lineTo(top, y - ROAD_STEP);
    ctx.lineTo(ROAD_WIDTH, y - ROAD_STEP);
    ctx.lineTo(ROAD_WIDTH, y);
    ctx.closePath();
    ctx.fill();

    // 海の色
    const water = ctx.createLinearGradient(
        275, 0, ROAD_WIDTH, 0
    );

    water.addColorStop(0, "#a6ded5");
    water.addColorStop(0.4, "#78c9cf");
    water.addColorStop(1, "#4b9db7");

    ctx.fillStyle = water;

    ctx.beginPath();
    ctx.moveTo(bottom + 10, y);
    ctx.lineTo(middle + 10, y - ROAD_STEP / 2);
    ctx.lineTo(top + 10, y - ROAD_STEP);
    ctx.lineTo(ROAD_WIDTH + 12, y - ROAD_STEP);
    ctx.lineTo(ROAD_WIDTH + 12, y);
    ctx.closePath();
    ctx.fill();

    // 白い波
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 1.7;

    ctx.beginPath();
    ctx.moveTo(bottom + 13, y);
    ctx.lineTo(middle + 13, y - ROAD_STEP / 2);
    ctx.lineTo(top + 13, y - ROAD_STEP);
    ctx.stroke();

    // 水面の反射
    for (let i = 0; i < 5; i++) {

        const step = row + landscapeRandom(row, i + 300);
        const edge = coastEdge(step) + 16;

        if (edge >= ROAD_WIDTH) continue;

        const x = edge + landscapeRandom(row, i + 350)
            * (ROAD_WIDTH - edge);

        const waveY = roadY(step);

        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.moveTo(x, waveY);
        ctx.lineTo(x + 8, waveY);
        ctx.stroke();
    }
}

// ==============================
// 立体感のある木を描く
// ==============================

function drawDetailedTree(x, y, size, area) {

    // 木の影
    ctx.beginPath();
    ctx.ellipse(
        x + 6, y + 8,
        size * 1.1, size * 0.7,
        0.3, 0, Math.PI * 2
    );

    ctx.fillStyle = "rgba(35,60,35,0.22)";
    ctx.fill();

    // 木の幹
    ctx.fillStyle = "#927653";
    ctx.fillRect(x - 2.5, y, 5, size);

    // 葉のグラデーション
    const leaf = ctx.createRadialGradient(
        x - size * 0.35,
        y - size * 0.4,
        1,
        x, y, size
    );

    leaf.addColorStop(0, area.light);
    leaf.addColorStop(1, area.leaf);

    // 葉のまとまり
    drawCircle(
        x - size * 0.35,
        y,
        size * 0.75,
        area.leaf
    );

    drawCircle(
        x + size * 0.4,
        y - size * 0.15,
        size * 0.72,
        area.leaf
    );

    drawCircle(x, y, size, leaf);

    // 光が当たる部分
    ctx.globalAlpha = 0.6;

    drawCircle(
        x - size * 0.35,
        y - size * 0.4,
        size * 0.4,
        area.light
    );

    ctx.globalAlpha = 1;
}

// ==============================
// エリアごとの景色を描く
// ==============================

function drawNewLandscape() {

    const flowerColors = [
        "#fff9df",
        "#efaec3",
        "#f7d875",
        "#c9b6e9"
    ];

    for (let row = viewEnd - ROAD_WINDOW - 3;
         row <= viewEnd + 2;
         row++) {

        const area = getArea(row);

        // 海岸エリア
        if (area.name === "海岸") {
            drawCoast(row);
        }

        // 森林では木を多くする
        const treeCount =
            area.name === "森林" ? 9 : 4;

        for (let i = 0; i < treeCount; i++) {

            const step = row +
                landscapeRandom(row, i + 400);

            const x = 15 +
                landscapeRandom(row, i + 450) * 330;

            const y = roadY(step);

            const size = 8 +
                landscapeRandom(row, i + 500) * 9;

            // 道の上に木を置かない
            if (Math.abs(x - roadX(step)) < size + 25) {
                continue;
            }

            // 海の中に木を置かない
            if (area.name === "海岸" &&
                x + size > coastEdge(step)) {
                continue;
            }

            drawDetailedTree(x, y, size, area);
        }

        // 花畑では花を多くする
        const flowerCount =
            area.name === "草原・花畑" ? 16 : 6;

        for (let i = 0; i < flowerCount; i++) {

            const step = row +
                landscapeRandom(row, i + 600);

            const x = 12 +
                landscapeRandom(row, i + 650) * 336;

            const y = roadY(step);

            // 道と海を避ける
            if (Math.abs(x - roadX(step)) < 22) {
                continue;
            }

            if (area.name === "海岸" &&
                x > coastEdge(step) - 5) {
                continue;
            }

            const color =
                area.name === "桜並木"
                ? "#f5c5d6"
                : flowerColors[i % flowerColors.length];

            drawFlower(x, y, color);
        }
    }
}


// ==============================
// 道の成長アニメーション
// ==============================

function animateRoadTo(target) {

    if (target === animationTarget) {
        return;
    }

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
    }

    const startCount = displayedCount;
    animationTarget = target;

    const duration = 900;
    const startTime = performance.now();

    const oldCamera =
        viewEnd * ROAD_STEP + cameraOffset;

    viewEnd = Math.max(ROAD_WINDOW, target);

    const newCamera = viewEnd * ROAD_STEP;

    const difference = oldCamera - newCamera;

    const startOffset =
        Math.abs(difference) <= ROAD_STEP * 3
        ? difference : 0;

    pastRoad.disabled = true;
    latestRoad.disabled = true;

    roadMessage.textContent =
        "新しい一歩を進んでいます…";

    // アニメーションを減らす端末設定
    if (window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches) {

        displayedCount = target;
        cameraOffset = 0;
        animationId = null;

        renderRoad(target);
        return;
    }

    function frame(now) {

        const progress = Math.min(
            (now - startTime) / duration,
            1
        );

        const eased =
            1 - Math.pow(1 - progress, 3);

        displayedCount =
            startCount +
            (target - startCount) * eased;

        cameraOffset =
            startOffset * (1 - eased);

        ctx.clearRect(
            0, 0, ROAD_WIDTH, ROAD_HEIGHT
        );

        drawTerrain();
        drawNewLandscape();
        drawRoad(displayedCount);
        drawCurrentPosition(displayedCount);

        if (progress < 1) {

            animationId =
                requestAnimationFrame(frame);

        } else {

            displayedCount = target;
            cameraOffset = 0;
            animationId = null;

            renderRoad(target);
        }
    }

    animationId = requestAnimationFrame(frame);
}
