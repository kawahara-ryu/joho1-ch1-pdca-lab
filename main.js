/**
 * たこ焼き探偵のPDCA問題解決ラボ
 * 『タントアール（SEGA 1993）』風 探偵ミニゲーム・ポップアーケード全マシマシ版
 */

// ==========================================
// 0. シャッフル・均等分散・完全順列ユーティリティ
// ==========================================
function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function buildDerangedPair(parts, slots) {
    const shuffledSlots = shuffleArray(slots);
    let shuffledParts = shuffleArray(parts);
    for (let attempt = 0; attempt < 40; attempt++) {
        if (!shuffledParts.some((p, i) => p.match === shuffledSlots[i].id)) break;
        shuffledParts = shuffleArray(parts);
    }
    if (shuffledParts.some((p, i) => p.match === shuffledSlots[i].id)) {
        shuffledParts = shuffledSlots.map((_, i) => {
            const shifted = shuffledSlots[(i + 1) % shuffledSlots.length];
            return parts.find(p => p.match === shifted.id);
        });
    }
    return { partsOrder: shuffledParts, slotsOrder: shuffledSlots };
}

function buildBalancedSlots(count, optionCount = 4) {
    const slots = [];
    const fullSets = Math.floor(count / optionCount);
    const rem = count % optionCount;
    for (let s = 0; s < fullSets; s++) {
        for (let k = 0; k < optionCount; k++) slots.push(k);
    }
    if (rem > 0) {
        const extra = shuffleArray(Array.from({ length: optionCount }, (_, k) => k)).slice(0, rem);
        slots.push(...extra);
    }
    return shuffleArray(slots);
}

function buildBalancedExamOptions(q, targetSlot) {
    const correctText = q.opts[q.ans];
    const distractors = shuffleArray(q.opts.filter((_, idx) => idx !== q.ans));
    const ordered = distractors.slice();
    ordered.splice(targetSlot, 0, correctText);
    return { ordered, ansIdx: targetSlot };
}

// ==========================================
// 1. サウンドエンジン（BGM初期OFF / SE独立ON / タントアール風ポップSE）
// ==========================================
class TakoSound {
    constructor() {
        this.ctx = null;
        this.bgmEnabled = false;
        this.seEnabled = true;
        this.currentTrack = null;
        this.bgmTitle = document.getElementById('bgm-title');
        this.bgmMain = document.getElementById('bgm-main');
    }

    initCtx() {
        if (!this.ctx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) this.ctx = new Ctx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    toggleBgm() {
        this.bgmEnabled = !this.bgmEnabled;
        const btn = document.getElementById('btn-bgm');
        if (btn) {
            btn.textContent = this.bgmEnabled ? '🎵 BGM: ON' : '🎵 BGM: OFF';
            btn.classList.toggle('is-on', this.bgmEnabled);
            btn.setAttribute('aria-pressed', String(this.bgmEnabled));
        }
        if (this.bgmEnabled) this.playBGM(state.currentStage === 0 ? 'title' : 'main');
        else this.stopAllBGM();
    }

    toggleSe() {
        this.seEnabled = !this.seEnabled;
        const btn = document.getElementById('btn-se');
        if (btn) {
            btn.textContent = this.seEnabled ? '🔊 SE: ON' : '🔇 SE: OFF';
            btn.classList.toggle('is-on', this.seEnabled);
            btn.setAttribute('aria-pressed', String(this.seEnabled));
        }
        if (this.seEnabled) this.playClick();
    }

    playBGM(type) {
        if (!this.bgmEnabled) return;
        const target = type === 'title' ? this.bgmTitle : this.bgmMain;
        if (this.currentTrack === type && target && !target.paused) return;
        this.stopAllBGM();
        this.currentTrack = type;
        if (target) {
            target.volume = type === 'title' ? 0.24 : 0.2;
            target.currentTime = 0;
            target.play().catch(() => {});
        }
    }

    stopAllBGM() {
        this.currentTrack = null;
        if (this.bgmTitle) this.bgmTitle.pause();
        if (this.bgmMain) this.bgmMain.pause();
    }

    playTone(freq, duration = 0.12, type = 'triangle', gainVal = 0.15) {
        if (!this.seEnabled) return;
        this.initCtx();
        if (!this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
            gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + duration);
        } catch (e) {}
    }

    playClick() { this.playTone(720, 0.045, 'triangle', 0.13); }
    playUnlock() {
        this.playTone(659.25, 0.08, 'triangle', 0.15);
        setTimeout(() => this.playTone(987.77, 0.13, 'triangle', 0.17), 70);
    }
    playSuccess() {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
            setTimeout(() => this.playTone(f, 0.14, 'triangle', 0.17), idx * 65);
        });
    }
    playAlert() {
        this.playTone(220, 0.16, 'sawtooth', 0.13);
        setTimeout(() => this.playTone(170, 0.22, 'sawtooth', 0.13), 120);
    }
    playFanfare() {
        [
            { f: 523.25, t: 0, d: 0.11 },
            { f: 659.25, t: 105, d: 0.11 },
            { f: 783.99, t: 210, d: 0.13 },
            { f: 1046.5, t: 335, d: 0.42 }
        ].forEach(n => setTimeout(() => this.playTone(n.f, n.d, 'triangle', 0.18), n.t));
    }
}

const sound = new TakoSound();

// ==========================================
// 2. アプリ全体ステート ＆ タントアール追跡ボード制御
// ==========================================
const state = {
    currentStage: 0,
    completedStages: new Set(),

    score: 0,
    stampTimer: null,

    // LAB 1
    l1SelectedPart: null,
    l1Slotted: { no_crit: null, free: null, qty: null, combine: null },
    l1PartsOrder: [],
    l1SlotsOrder: [],
    l1SortDone: false,
    l1QuizIdx: 0,
    l1QuizScore: 0,
    l1QuizLocked: false,
    l1QuizDone: false,
    l1Cleared: false,

    // LAB 2
    l2NotesOrder: [],
    l2SelectedNote: null,
    l2Placed: new Set(),
    l2KjDone: false,
    l2QuizIdx: 0,
    l2QuizScore: 0,
    l2QuizLocked: false,
    l2QuizDone: false,
    l2Cleared: false,

    // LAB 3
    l3MeceQueue: [],
    l3MeceIdx: 0,
    l3MeceScore: 0,
    l3MeceLocked: false,
    l3MeceDone: false,
    l3QuizIdx: 0,
    l3QuizScore: 0,
    l3QuizLocked: false,
    l3QuizDone: false,
    l3Cleared: false,

    // LAB 4
    l4GanttStart: 5,
    l4GanttDone: false,
    l4SelectedPart: null,
    l4Slotted: { self: null, peer: null, external: null },
    l4PartsOrder: [],
    l4SlotsOrder: [],
    l4SortDone: false,
    l4Cleared: false,

    // EXAM
    examPerfect: false
};

function updateTantoBoard() {
    const sc = document.getElementById('tanto-score-val');
    const cl = document.getElementById('tanto-clear-val');
    if (sc) sc.textContent = String(state.score).padStart(6, '0');
    if (cl) cl.textContent = `${state.completedStages.size} / 5`;

    const activeIdx = state.currentStage === 'clear' ? 5 : Number(state.currentStage || 0);
    for (let i = 0; i <= 5; i++) {
        const el = document.getElementById(`chase-step-${i}`);
        if (!el) continue;
        const isDone = i === 0 ? state.completedStages.size > 0 : state.completedStages.has(i);
        el.classList.toggle('done', isDone);
        el.classList.toggle('active', activeIdx === i);
        const iconSpan = el.querySelector('span');
        if (iconSpan) {
            if (activeIdx === i) iconSpan.textContent = '🐙';
            else if (i === 5) iconSpan.textContent = isDone ? '🏆' : '🍆';
            else iconSpan.textContent = ['🏠', '🔄', '🗂️', '🌳', '📅'][i];
        }
    }
}

function showTantoStamp(text, isNg = false) {
    const el = document.getElementById('tanto-stamp');
    if (!el) return;
    el.textContent = text;
    el.className = `tanto-stamp show ${isNg ? 'ng' : ''}`;
    if (state.stampTimer) clearTimeout(state.stampTimer);
    state.stampTimer = setTimeout(() => el.classList.remove('show'), 1600);
}

function addTantoScore(pts, stampText = '') {
    state.score += pts;
    updateTantoBoard();
    if (stampText) showTantoStamp(stampText, false);
}

function startDetective() {
    sound.playUnlock();
    showTantoStamp('🎲 捜査スタート！');
    goToStage(1);
}

function goToStage(stageNum) {
    state.currentStage = stageNum;
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
    const targetId = stageNum === 0
        ? 'screen-title'
        : (stageNum === 'clear' ? 'screen-clear' : `screen-stage${stageNum}`);
    const target = document.getElementById(targetId);
    if (target) target.classList.add('active');

    updateNav();
    updateTantoBoard();
    if (stageNum === 0) sound.playBGM('title');
    else sound.playBGM('main');

    if (stageNum === 1) initLab1();
    if (stageNum === 2) initLab2();
    if (stageNum === 3) initLab3();
    if (stageNum === 4) initLab4();
    if (stageNum === 5) startExam(false);
    if (stageNum === 'clear') initClear();

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function jumpToStage(num) {
    sound.playClick();
    goToStage(num);
}

function updateNav() {
    for (let i = 1; i <= 5; i++) {
        const el = document.getElementById(`nav-${i}`);
        if (!el) continue;
        el.classList.toggle('active', state.currentStage === i);
        el.classList.toggle('completed', state.completedStages.has(i));
    }
    updateTantoBoard();
}

// ==========================================
// 3. GAME 1 (LAB 1): ブレスト4原則 ＆ PDCA/PPDAC
// ==========================================
const LAB1_PARTS = [
    { id: 'bs_nocrit', title: '① 「それ無理じゃない？」と否定しない', desc: '出た意見の良い点を受け止め萎縮させない', match: 'no_crit' },
    { id: 'bs_free', title: '② 「図書館にカフェや猫を置く！」など奇抜案歓迎', desc: '常識にとらわれないユニークな発想を大切にする', match: 'free' },
    { id: 'bs_qty', title: '③ 10分間でとにかく50個アイデアを出す！', desc: '完成度より数を増やして発想の幅を広げる', match: 'qty' },
    { id: 'bs_comb', title: '④ 他人の2案を合体させて新企画へ進化させる', desc: '別々のアイデアを掛け合わせて発展させる', match: 'combine' }
];

const LAB1_SLOTS = [
    { id: 'no_crit', name: '批判厳禁', hint: '否定NG' },
    { id: 'free', name: '自由奔放', hint: '奇抜歓迎' },
    { id: 'qty', name: '質より量', hint: '数重視' },
    { id: 'combine', name: '結合改善', hint: '合体進化' }
];

const LAB1_QUIZZES = [
    {
        text: 'PDCAサイクル（Plan → Do → Check → Act）の「C」が表す段階として正しいものはどれ？',
        opts: [
            'Check（実行結果を評価する段階）',
            'Change（最初に計画を変更する段階）',
            'Collect（情報を大量に収集する段階）'
        ],
        ans: 0,
        exp: 'PDCAは Plan（計画）→ Do（実行）→ Check（評価）→ Act（改善）！評価結果を戻すのがフィードバックだタコ！'
    },
    {
        text: 'Problem→Plan→Data→Analysis→Conclusionを回し、データ根拠の政策立案（EBPM）で使われる枠組みは？',
        opts: [
            'PPDACサイクル（データ分析型）',
            'PDCAサイクル（品質管理の4段階）',
            'LATCH法（情報の5つの分類法則）'
        ],
        ans: 0,
        exp: 'データ収集（Data）と分析（Analysis）を明示した5段階サイクルが「PPDACサイクル」だタコ！'
    }
];

function initLab1() {
    if (state.l1PartsOrder.length === 0) {
        const pair = buildDerangedPair(LAB1_PARTS, LAB1_SLOTS);
        state.l1PartsOrder = pair.partsOrder;
        state.l1SlotsOrder = pair.slotsOrder;
    }
    renderLab1Sort();
    renderLab1Quiz();
    updateLab1Missions();
}

function renderLab1Sort() {
    const pool = document.getElementById('l1-parts-pool');
    const grid = document.getElementById('l1-slots-grid');
    if (!pool || !grid) return;

    pool.innerHTML = '';
    state.l1PartsOrder.forEach(part => {
        const isSlotted = Object.values(state.l1Slotted).includes(part.id);
        const isSel = state.l1SelectedPart === part.id;
        const div = document.createElement('div');
        div.className = `sort-chip ${isSlotted ? 'slotted' : ''} ${isSel ? 'selected' : ''}`;
        div.dataset.partId = part.id;
        div.innerHTML = `<div class="sort-chip-title">${part.title}</div><div class="sort-chip-desc">${part.desc}</div>`;
        div.onclick = () => {
            if (isSlotted || state.l1SortDone) return;
            sound.playClick();
            state.l1SelectedPart = (state.l1SelectedPart === part.id) ? null : part.id;
            renderLab1Sort();
        };
        pool.appendChild(div);
    });

    grid.innerHTML = '';
    state.l1SlotsOrder.forEach(slot => {
        const pid = state.l1Slotted[slot.id];
        const part = LAB1_PARTS.find(p => p.id === pid);
        const card = document.createElement('div');
        card.className = `sort-slot ${state.l1SelectedPart ? 'target' : ''}`;
        card.id = `l1-slot-${slot.id}`;
        card.innerHTML = `
            <div class="slot-head"><span class="slot-name">${slot.name}</span><span class="slot-hint">${slot.hint}</span></div>
            <div class="slot-drop ${part ? 'filled' : ''}">${part ? `📌 ${part.title}` : 'ここにカードを配置'}</div>
        `;
        const drop = card.querySelector('.slot-drop');
        if (drop) {
            drop.onclick = () => {
                if (state.l1SortDone) return;
                if (!state.l1SelectedPart) {
                    if (state.l1Slotted[slot.id]) {
                        sound.playClick();
                        state.l1Slotted[slot.id] = null;
                        renderLab1Sort();
                    }
                    return;
                }
                sound.playClick();
                state.l1Slotted[slot.id] = state.l1SelectedPart;
                state.l1SelectedPart = null;
                renderLab1Sort();
            };
        }
        grid.appendChild(card);
    });

    const vBtn = document.getElementById('l1-verify-btn');
    if (vBtn) vBtn.disabled = !Object.values(state.l1Slotted).every(v => v !== null) || state.l1SortDone;
}

function verifyLab1Sort() {
    let allOk = true;
    LAB1_SLOTS.forEach(slot => {
        const part = LAB1_PARTS.find(p => p.id === state.l1Slotted[slot.id]);
        const card = document.getElementById(`l1-slot-${slot.id}`);
        if (part && part.match === slot.id) {
            if (card) card.className = 'sort-slot correct';
        } else {
            if (card) card.className = 'sort-slot wrong';
            allOk = false;
        }
    });
    const fb = document.getElementById('l1-sort-fb');
    if (allOk) {
        state.l1SortDone = true;
        sound.playUnlock();
        addTantoScore(2000, '💮 クリア！！ +2000');
        const vBtn = document.getElementById('l1-verify-btn');
        if (vBtn) vBtn.disabled = true;
        if (fb) { fb.className = 'inline-fb show ok'; fb.innerHTML = '✅ <strong>CLEAR条件 ① 達成！</strong> ブレーンストーミング4原則（批判厳禁・自由奔放・質より量・結合改善）を完全制覇タコ！'; }
        updateLab1Missions();
    } else {
        sound.playAlert();
        showTantoStamp('💦 ざんねん！見直そう！', true);
        if (fb) { fb.className = 'inline-fb show ng'; fb.innerHTML = '❌ <strong>惜しいタコ！</strong> 赤い枠のカードをタップして外し、原則名と照合して入れ替えよう！'; }
    }
}

function showCycleDemo(mode) {
    sound.playClick();
    ['pdca', 'ppdac', 'gap'].forEach(k => {
        const b = document.getElementById(`btn-cyc-${k}`);
        if (b) b.classList.toggle('active', k === mode);
    });
    const box = document.getElementById('l1-cycle-desc');
    if (!box) return;
    if (mode === 'pdca') {
        box.innerHTML = '<strong>PDCAサイクル：</strong><code>Plan（計画）→ Do（実行）→ Check（評価）→ Act（改善）</code>を繰り返して問題解決する基本手法！';
    } else if (mode === 'ppdac') {
        box.innerHTML = '<strong>PPDACサイクル：</strong><code>Problem（問題）→ Plan（計画）→ Data（データ収集）→ Analysis（分析）→ Conclusion（結論）</code>。EBPMでも活用！';
    } else {
        box.innerHTML = '<strong>問題＝「あるべき姿（理想）」と「現実」のギャップ！</strong> 評価結果を前段階へ戻して改善する仕組みを<strong>フィードバック</strong>というタコ！';
    }
}

function renderLab1Quiz() {
    const q = LAB1_QUIZZES[state.l1QuizIdx];
    const cnt = document.getElementById('l1-q-counter');
    const st = document.getElementById('l1-q-status');
    const txt = document.getElementById('l1-q-text');
    const opts = document.getElementById('l1-q-opts');
    const fb = document.getElementById('l1-q-fb');
    const nxt = document.getElementById('l1-q-next-row');

    if (cnt) cnt.textContent = `チェック ${state.l1QuizIdx + 1} / ${LAB1_QUIZZES.length}`;
    if (st) st.textContent = state.l1QuizDone ? '✅ 2問クリア済み！' : '正解を選ぼう！';
    if (!q || !opts) return;

    state.l1QuizLocked = state.l1QuizDone;
    if (txt) txt.textContent = q.text;
    if (fb) { fb.className = 'inline-fb'; fb.innerHTML = ''; }
    if (nxt) nxt.style.display = 'none';
    opts.innerHTML = '';

    const correctTxt = q.opts[q.ans];
    shuffleArray(q.opts).forEach(optTxt => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'qi-btn';
        b.textContent = optTxt;
        b.disabled = state.l1QuizDone;
        b.onclick = () => {
            if (state.l1QuizLocked) return;
            if (optTxt === correctTxt) {
                state.l1QuizLocked = true;
                state.l1QuizScore++;
                sound.playUnlock();
                addTantoScore(1000, '💮 正解！ +1000');
                b.classList.add('ok');
                opts.querySelectorAll('button').forEach(x => { x.disabled = true; });
                if (fb) { fb.className = 'inline-fb show ok'; fb.innerHTML = `✅ <strong>正解！</strong> ${q.exp}`; }
                if (state.l1QuizIdx < LAB1_QUIZZES.length - 1) {
                    if (nxt) nxt.style.display = 'flex';
                } else {
                    state.l1QuizDone = true;
                    if (st) st.textContent = '✅ 2問クリア！';
                }
                updateLab1Missions();
            } else {
                sound.playAlert();
                showTantoStamp('💦 ざんねん！', true);
                b.classList.add('ng');
                b.disabled = true;
                if (fb) { fb.className = 'inline-fb show ng'; fb.innerHTML = '❌ 惜しいタコ！上の解説タブを見て選び直そう！'; }
            }
        };
        opts.appendChild(b);
    });
}

function nextLab1Quiz() { sound.playClick(); state.l1QuizIdx++; renderLab1Quiz(); }

function updateLab1Missions() {
    const m1 = document.getElementById('l1-m1');
    const m2 = document.getElementById('l1-m2');
    const sc = document.getElementById('l1-q-score');
    const msg = document.getElementById('l1-footer-msg');
    const nxt = document.getElementById('l1-next-btn');

    if (sc) sc.textContent = state.l1QuizScore;
    if (m1) { m1.classList.toggle('done', state.l1SortDone); const ic = m1.querySelector('.m-icon'); if (ic) ic.textContent = state.l1SortDone ? '✅' : '⬜'; }
    if (m2) { m2.classList.toggle('done', state.l1QuizDone); const ic = m2.querySelector('.m-icon'); if (ic) ic.textContent = state.l1QuizDone ? '✅' : '⬜'; }

    const done = (state.l1SortDone ? 1 : 0) + (state.l1QuizDone ? 1 : 0);
    if (done === 2) {
        if (!state.l1Cleared) {
            state.l1Cleared = true;
            sound.playSuccess();
            showTantoStamp('💮 GAME 1 クリア！！');
        }
        if (msg) msg.innerHTML = '🎉 <strong>GAME 1 クリアタコ！</strong> すごろく1マス前進！次はKJ法＆一次情報へ！';
        if (nxt) nxt.style.display = 'inline-block';
        state.completedStages.add(1);
        updateNav();
    } else if (msg) {
        msg.textContent = `🎯 進捗 (${done} / 2)：${!state.l1SortDone ? 'STEP 1（4原則仕分け）' : 'STEP 2（PDCAチェック）'}を完了しよう！`;
    }
}

// ==========================================
// 4. GAME 2 (LAB 2): 付箋KJ法ボード ＆ 一次情報／数値目標
// ==========================================
const KJ_NOTES = [
    { id: 'n1', text: '開館時間が短く放課後に閉まる', group: 'time' },
    { id: 'n2', text: '自習机が少なくて座れない', group: 'time' },
    { id: 'n3', text: '新刊本の入荷情報が届かない', group: 'pr' },
    { id: 'n4', text: 'そもそも図書館の場所を知らない', group: 'pr' },
    { id: 'n5', text: '調べ物はスマホ検索で済ませる', group: 'habit' },
    { id: 'n6', text: '紙の本を読む習慣が減っている', group: 'habit' }
];

const LAB2_QUIZZES = [
    {
        text: '図書館の利用者増加に向けた「目標」の設定として、最も望ましいものはどれ？',
        opts: [
            '1か月あたりの来館者数を前年比20%増やす',
            'みんなが図書館をとても好きになるようにする',
            '1週間以内に全校生徒へ毎日10冊ずつ借りさせる'
        ],
        ans: 0,
        exp: '目標は「対象が明確」「実行可能」「行動や結果が数値で表される」ことが重要（教科書p.26）！'
    },
    {
        text: 'フィールドワークで図書館の司書や来館者へ直接インタビューして得た生のデータはどっち？',
        opts: [
            '一次情報（自分で直接調査・観察した情報）',
            '二次情報（他者が書籍やWebへまとめた情報）',
            '仮名加工情報（識別不可へ加工された統計）'
        ],
        ans: 0,
        exp: '自分で直接観察・聞き取り調査をして得たオリジナルな情報が「一次情報」、すでにまとめられた本やWebが「二次情報」だタコ！'
    }
];

function initLab2() {
    if (state.l2NotesOrder.length === 0) state.l2NotesOrder = shuffleArray(KJ_NOTES);
    renderKjBoard();
    renderLab2Quiz();
    updateLab2Missions();
}

function renderKjBoard() {
    const pool = document.getElementById('l2-kj-pool');
    if (!pool) return;
    pool.innerHTML = '';
    state.l2NotesOrder.forEach(note => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `kj-note ${state.l2SelectedNote === note.id ? 'selected' : ''} ${state.l2Placed.has(note.id) ? 'placed' : ''}`;
        b.dataset.noteId = note.id;
        b.textContent = `📝 ${note.text}`;
        b.onclick = () => {
            if (state.l2Placed.has(note.id)) return;
            sound.playClick();
            state.l2SelectedNote = (state.l2SelectedNote === note.id) ? null : note.id;
            renderKjBoard();
        };
        pool.appendChild(b);
    });
}

function placeKjNote(groupKey) {
    if (!state.l2SelectedNote || state.l2KjDone) return;
    const note = KJ_NOTES.find(n => n.id === state.l2SelectedNote);
    const fb = document.getElementById('l2-kj-fb');
    if (!note) return;

    if (note.group === groupKey) {
        state.l2Placed.add(note.id);
        state.l2SelectedNote = null;
        sound.playUnlock();
        addTantoScore(400, '📝 ペタッ！ +400');
        const box = document.getElementById(`kj-placed-${groupKey}`);
        if (box) {
            const item = document.createElement('div');
            item.className = 'kj-stuck';
            item.textContent = `✅ ${note.text}`;
            box.appendChild(item);
        }
        if (state.l2Placed.size >= KJ_NOTES.length) {
            state.l2KjDone = true;
            if (fb) { fb.className = 'inline-fb show ok'; fb.innerHTML = '🎉 <strong>CLEAR条件 ① 達成！</strong> 似た付箋をグループ化してラベルを付ける「KJ法」で原因が丸見えになったタコ！'; }
        } else if (fb) {
            fb.className = 'inline-fb show ok';
            fb.innerHTML = `✅ ナイス仕分け！残り ${KJ_NOTES.length - state.l2Placed.size} 枚の付箋も分類しよう！`;
        }
        renderKjBoard();
        updateLab2Missions();
    } else {
        sound.playAlert();
        showTantoStamp('💦 別のグループだタコ！', true);
        if (fb) { fb.className = 'inline-fb show ng'; fb.innerHTML = `❌ 「${note.text}」は別のグループだタコ！時間・環境／広報不足／読書離れのどれか見直そう！`; }
    }
}

function renderLab2Quiz() {
    const q = LAB2_QUIZZES[state.l2QuizIdx];
    const cnt = document.getElementById('l2-q-counter');
    const st = document.getElementById('l2-q-status');
    const txt = document.getElementById('l2-q-text');
    const opts = document.getElementById('l2-q-opts');
    const fb = document.getElementById('l2-q-fb');
    const nxt = document.getElementById('l2-q-next-row');

    if (cnt) cnt.textContent = `チェック ${state.l2QuizIdx + 1} / ${LAB2_QUIZZES.length}`;
    if (st) st.textContent = state.l2QuizDone ? '✅ 2問クリア済み！' : '正解を選ぼう！';
    if (!q || !opts) return;

    state.l2QuizLocked = state.l2QuizDone;
    if (txt) txt.textContent = q.text;
    if (fb) { fb.className = 'inline-fb'; fb.innerHTML = ''; }
    if (nxt) nxt.style.display = 'none';
    opts.innerHTML = '';

    const correctTxt = q.opts[q.ans];
    shuffleArray(q.opts).forEach(optTxt => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'qi-btn';
        b.textContent = optTxt;
        b.disabled = state.l2QuizDone;
        b.onclick = () => {
            if (state.l2QuizLocked) return;
            if (optTxt === correctTxt) {
                state.l2QuizLocked = true;
                state.l2QuizScore++;
                sound.playUnlock();
                addTantoScore(1000, '💮 正解！ +1000');
                b.classList.add('ok');
                opts.querySelectorAll('button').forEach(x => { x.disabled = true; });
                if (fb) { fb.className = 'inline-fb show ok'; fb.innerHTML = `✅ <strong>正解！</strong> ${q.exp}`; }
                if (state.l2QuizIdx < LAB2_QUIZZES.length - 1) {
                    if (nxt) nxt.style.display = 'flex';
                } else {
                    state.l2QuizDone = true;
                    if (st) st.textContent = '✅ 2問クリア！';
                }
                updateLab2Missions();
            } else {
                sound.playAlert();
                showTantoStamp('💦 ざんねん！', true);
                b.classList.add('ng');
                b.disabled = true;
                if (fb) { fb.className = 'inline-fb show ng'; fb.innerHTML = '❌ 惜しいタコ！実行可能な数値目標・生の一次情報の定義を思い出そう！'; }
            }
        };
        opts.appendChild(b);
    });
}

function nextLab2Quiz() { sound.playClick(); state.l2QuizIdx++; renderLab2Quiz(); }

function updateLab2Missions() {
    const m1 = document.getElementById('l2-m1');
    const m2 = document.getElementById('l2-m2');
    const kc = document.getElementById('l2-kj-count');
    const qs = document.getElementById('l2-q-score');
    const msg = document.getElementById('l2-footer-msg');
    const nxt = document.getElementById('l2-next-btn');

    if (kc) kc.textContent = state.l2Placed.size;
    if (qs) qs.textContent = state.l2QuizScore;
    if (m1) { m1.classList.toggle('done', state.l2KjDone); const ic = m1.querySelector('.m-icon'); if (ic) ic.textContent = state.l2KjDone ? '✅' : '⬜'; }
    if (m2) { m2.classList.toggle('done', state.l2QuizDone); const ic = m2.querySelector('.m-icon'); if (ic) ic.textContent = state.l2QuizDone ? '✅' : '⬜'; }

    const done = (state.l2KjDone ? 1 : 0) + (state.l2QuizDone ? 1 : 0);
    if (done === 2) {
        if (!state.l2Cleared) {
            state.l2Cleared = true;
            sound.playSuccess();
            showTantoStamp('💮 GAME 2 クリア！！');
        }
        if (msg) msg.innerHTML = '🎉 <strong>GAME 2 クリアタコ！</strong> KJ法の構造化・数値目標・一次情報を完全攻略！';
        if (nxt) nxt.style.display = 'inline-block';
        state.completedStages.add(2);
        updateNav();
    } else if (msg) {
        msg.textContent = `🎯 進捗 (${done} / 2)：${!state.l2KjDone ? `KJ法付箋分類（残り ${6 - state.l2Placed.size} 枚）` : 'STEP 2（2問チェック）'}を完了しよう！`;
    }
}

// ==========================================
// 5. GAME 3 (LAB 3): MECE診断 ＆ テキストマイニング共起マップ／トレードオフ
// ==========================================
const MINING_NODES = {
    library: '<strong>「図書館」（84回・最大円）：</strong>「放課後」「自習席」と太い線で結ばれており、同じ回答文に一緒に登場する（共起する）頻度が高いことが一目でわかる！',
    afterschool: '<strong>「放課後」（62回・中円）：</strong>「図書館」「自習席」と強く共起！放課後の開館時間・席不足が最大のボトルネックという仮説が立てられる！',
    seat: '<strong>「自習席」（51回・中円）：</strong>「足りない」「放課後」と共起！自由記述を単語へ区切って分析するテキストマイニングならではの気づきだタコ！',
    phone: '<strong>「スマホ」（38回・小円）：</strong>他の語とは細い点線でつながり、「調べ物はスマホ」という独立した利用習慣グループが見えてくる！'
};

function inspectMiningNode(key, btnEl) {
    sound.playClick();
    document.querySelectorAll('.tm-node').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
    const desc = document.getElementById('tm-viz-desc');
    if (desc && MINING_NODES[key]) desc.innerHTML = MINING_NODES[key];
}

const MECE_CASES = [
    { id: 'missing', branches: ['1年生', '2年生'], isMece: false, exp: '「3年生」が抜け落ちている（<strong>漏れ</strong>がある）ため MECE ではないチク！' },
    { id: 'overlap', branches: ['運動部', '文化部', '委員会'], isMece: false, exp: '部活と委員会を兼任する生徒の<strong>重複</strong>があり、帰宅部の<strong>漏れ</strong>もあるため MECE ではないチク！' },
    { id: 'perfect', branches: ['1年生', '2年生', '3年生'], isMece: true, exp: '高校の全校生徒を<strong>漏れなく・重複なく</strong>分けているため完璧な MECE だチク！' }
];

const LAB3_QUIZZES = [
    {
        text: '「広く周知すると予算や準備時間が悪化する」ように、一方を改善すると他方が悪化する相反関係は？',
        opts: [
            'トレードオフ（相反する要素の関係）',
            'フィードバック（評価を前段階へ戻す）',
            'コンセンサス（利害関係者の合意形成）'
        ],
        ans: 0,
        exp: '品質とコスト、周知範囲と準備時間のように「あちらを立てればこちらが立たず」の関係を「トレードオフ」というタコ！'
    },
    {
        text: 'アンケートの自由記述文を単語や文節へ区切り、出現頻度や単語間の共起関係を分析する手法は？',
        opts: [
            'テキストマイニング（文章データの分析）',
            'ブレーンストーミング（複数人の発想法）',
            'ガントチャート（作業計画の工程管理表）'
        ],
        ans: 0,
        exp: '2024進研模試でも出題！文章を単語へ分解して出現頻度（円の大きさ）や共起関係（線）を可視化するのが「テキストマイニング」だタコ！'
    }
];

function initLab3() {
    if (state.l3MeceQueue.length === 0) state.l3MeceQueue = shuffleArray(MECE_CASES);
    renderMeceCase();
    renderLab3Quiz();
    updateLab3Missions();
}

function renderMeceCase() {
    const c = state.l3MeceQueue[state.l3MeceIdx];
    const cnt = document.getElementById('l3-mece-counter');
    const br = document.getElementById('l3-mece-branches');
    const fb = document.getElementById('l3-mece-fb');
    const nxt = document.getElementById('l3-mece-next-row');
    const bOk = document.getElementById('btn-mece-ok');
    const bNg = document.getElementById('btn-mece-ng');

    if (cnt) cnt.textContent = `分類案 ${state.l3MeceIdx + 1} / ${state.l3MeceQueue.length}`;
    if (!c || !br) return;
    state.l3MeceLocked = state.l3MeceDone;
    br.innerHTML = c.branches.map(x => `<span class="tree-leaf">${x}</span>`).join('');
    if (fb) { fb.className = 'inline-fb'; fb.innerHTML = ''; }
    if (nxt) nxt.style.display = 'none';
    if (bOk) bOk.disabled = state.l3MeceDone;
    if (bNg) bNg.disabled = state.l3MeceDone;
}

function answerMece(userSaysMece) {
    if (state.l3MeceLocked || state.l3MeceDone) return;
    const c = state.l3MeceQueue[state.l3MeceIdx];
    if (!c) return;
    const fb = document.getElementById('l3-mece-fb');
    const nxt = document.getElementById('l3-mece-next-row');
    const bOk = document.getElementById('btn-mece-ok');
    const bNg = document.getElementById('btn-mece-ng');

    if (userSaysMece === c.isMece) {
        state.l3MeceLocked = true;
        state.l3MeceScore++;
        sound.playUnlock();
        addTantoScore(1000, '💮 MECE判定OK！ +1000');
        if (bOk) bOk.disabled = true;
        if (bNg) bNg.disabled = true;
        if (fb) { fb.className = 'inline-fb show ok'; fb.innerHTML = `✅ <strong>判定正解！</strong> ${c.exp}`; }
        if (state.l3MeceIdx < state.l3MeceQueue.length - 1) {
            if (nxt) nxt.style.display = 'flex';
        } else {
            state.l3MeceDone = true;
        }
        updateLab3Missions();
    } else {
        sound.playAlert();
        showTantoStamp('💦 漏れ・ダブり確認！', true);
        if (userSaysMece && bOk) bOk.disabled = true;
        if (!userSaysMece && bNg) bNg.disabled = true;
        if (fb) { fb.className = 'inline-fb show ng'; fb.innerHTML = '❌ 惜しいチク！全校生徒（1〜3年生）の中に「漏れ」や「重複」がいないか考えよう！'; }
    }
}

function nextMeceCase() { sound.playClick(); state.l3MeceIdx++; renderMeceCase(); }

function renderLab3Quiz() {
    const q = LAB3_QUIZZES[state.l3QuizIdx];
    const cnt = document.getElementById('l3-q-counter');
    const st = document.getElementById('l3-q-status');
    const txt = document.getElementById('l3-q-text');
    const opts = document.getElementById('l3-q-opts');
    const fb = document.getElementById('l3-q-fb');
    const nxt = document.getElementById('l3-q-next-row');

    if (cnt) cnt.textContent = `チェック ${state.l3QuizIdx + 1} / ${LAB3_QUIZZES.length}`;
    if (st) st.textContent = state.l3QuizDone ? '✅ 2問クリア済み！' : '正解を選ぼう！';
    if (!q || !opts) return;

    state.l3QuizLocked = state.l3QuizDone;
    if (txt) txt.textContent = q.text;
    if (fb) { fb.className = 'inline-fb'; fb.innerHTML = ''; }
    if (nxt) nxt.style.display = 'none';
    opts.innerHTML = '';

    const correctTxt = q.opts[q.ans];
    shuffleArray(q.opts).forEach(optTxt => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'qi-btn';
        b.textContent = optTxt;
        b.disabled = state.l3QuizDone;
        b.onclick = () => {
            if (state.l3QuizLocked) return;
            if (optTxt === correctTxt) {
                state.l3QuizLocked = true;
                state.l3QuizScore++;
                sound.playUnlock();
                addTantoScore(1000, '💮 正解！ +1000');
                b.classList.add('ok');
                opts.querySelectorAll('button').forEach(x => { x.disabled = true; });
                if (fb) { fb.className = 'inline-fb show ok'; fb.innerHTML = `✅ <strong>正解！</strong> ${q.exp}`; }
                if (state.l3QuizIdx < LAB3_QUIZZES.length - 1) {
                    if (nxt) nxt.style.display = 'flex';
                } else {
                    state.l3QuizDone = true;
                    if (st) st.textContent = '✅ 2問クリア！';
                }
                updateLab3Missions();
            } else {
                sound.playAlert();
                showTantoStamp('💦 ざんねん！', true);
                b.classList.add('ng');
                b.disabled = true;
                if (fb) { fb.className = 'inline-fb show ng'; fb.innerHTML = '❌ 惜しいタコ！上の比較カード＆共起マップを見直して選び直そう！'; }
            }
        };
        opts.appendChild(b);
    });
}

function nextLab3Quiz() { sound.playClick(); state.l3QuizIdx++; renderLab3Quiz(); }

function updateLab3Missions() {
    const m1 = document.getElementById('l3-m1');
    const m2 = document.getElementById('l3-m2');
    const ms = document.getElementById('l3-mece-score');
    const qs = document.getElementById('l3-q-score');
    const msg = document.getElementById('l3-footer-msg');
    const nxt = document.getElementById('l3-next-btn');

    if (ms) ms.textContent = state.l3MeceScore;
    if (qs) qs.textContent = state.l3QuizScore;
    if (m1) { m1.classList.toggle('done', state.l3MeceDone); const ic = m1.querySelector('.m-icon'); if (ic) ic.textContent = state.l3MeceDone ? '✅' : '⬜'; }
    if (m2) { m2.classList.toggle('done', state.l3QuizDone); const ic = m2.querySelector('.m-icon'); if (ic) ic.textContent = state.l3QuizDone ? '✅' : '⬜'; }

    const done = (state.l3MeceDone ? 1 : 0) + (state.l3QuizDone ? 1 : 0);
    if (done === 2) {
        if (!state.l3Cleared) {
            state.l3Cleared = true;
            sound.playSuccess();
            showTantoStamp('💮 GAME 3 クリア！！');
        }
        if (msg) msg.innerHTML = '🎉 <strong>GAME 3 クリアタコ！</strong> MECEロジックツリー・共起マイニング・トレードオフを完全攻略！';
        if (nxt) nxt.style.display = 'inline-block';
        state.completedStages.add(3);
        updateNav();
    } else if (msg) {
        msg.textContent = `🎯 進捗 (${done} / 2)：${!state.l3MeceDone ? `MECE判定（残り ${3 - state.l3MeceScore} 問）` : 'STEP 2（2問チェック）'}を完了しよう！`;
    }
}

// ==========================================
// 6. GAME 4 (LAB 4): ガントチャート修正 ＆ 3つの評価
// ==========================================
const LAB4_PARTS = [
    { id: 'ev_self', title: '① 実行した自分たち自身で振り返る', desc: '厳しすぎず甘すぎず客観的に見直す', match: 'self' },
    { id: 'ev_peer', title: '② 同じクラスの班同士で評価し合う', desc: '人間関係に流されず公平に指摘し合う', match: 'peer' },
    { id: 'ev_ext', title: '③ 来館した他学年や地域の人へ調査', desc: '実行者以外の第三者・専門家の視点を得る', match: 'external' }
];

const LAB4_SLOTS = [
    { id: 'self', name: '自己評価', hint: '自分自身' },
    { id: 'peer', name: '相互評価', hint: '仲間同士' },
    { id: 'external', name: '外部評価', hint: '第三者' }
];

function initLab4() {
    if (state.l4PartsOrder.length === 0) {
        const pair = buildDerangedPair(LAB4_PARTS, LAB4_SLOTS);
        state.l4PartsOrder = pair.partsOrder;
        state.l4SlotsOrder = pair.slotsOrder;
    }
    onGanttChange(state.l4GanttStart, true);
    renderLab4Sort();
    updateLab4Missions();
}

function onGanttChange(val, silent = false) {
    const startDay = parseInt(val, 10);
    state.l4GanttStart = startDay;
    const endDay = startDay + 1;

    const lbl = document.getElementById('l4-gantt-day-lbl');
    const bar = document.getElementById('gantt-bar-print');
    const fb = document.getElementById('l4-gantt-fb');

    if (lbl) lbl.textContent = `${startDay}日目（${startDay}〜${endDay}日）`;
    if (bar) {
        bar.style.left = `${((startDay - 1) / 12) * 100}%`;
        bar.textContent = `${startDay}〜${endDay}日`;
    }

    const isValid = (startDay >= 8 && endDay <= 10);
    if (bar) bar.className = `gantt-bar ${isValid ? 'bar-ok' : 'bar-conflict'}`;

    if (isValid) {
        if (!state.l4GanttDone) {
            state.l4GanttDone = true;
            if (!silent) {
                sound.playUnlock();
                addTantoScore(1500, '📅 工程矛盾解消！ +1500');
            }
            const sl = document.getElementById('l4-gantt-slider');
            if (sl) sl.classList.remove('guide-glow');
        } else if (!silent) {
            sound.playClick();
        }
        if (fb) {
            fb.className = 'inline-fb show ok';
            fb.innerHTML = '✅ <strong>CLEAR条件 ① 達成！工程矛盾を完全解消！</strong> ②パンフ作成の後かつ④評価の前に収まり、理想的なガントチャートが完成！';
        }
        updateLab4Missions();
    } else {
        if (!silent) sound.playClick();
        if (fb) {
            fb.className = 'inline-fb show ng';
            fb.innerHTML = startDay < 8
                ? '🚨 <strong>工程矛盾！</strong> ②パンフ作成（〜7日）の完了前に印刷が始まってしまうタコ！8〜9日開始にずらそう！'
                : '🚨 <strong>工程矛盾！</strong> ④アンケート評価（11〜12日）と重なっているタコ！8〜9日開始へ戻そう！';
        }
    }
}

function renderLab4Sort() {
    const pool = document.getElementById('l4-parts-pool');
    const grid = document.getElementById('l4-slots-grid');
    if (!pool || !grid) return;

    pool.innerHTML = '';
    state.l4PartsOrder.forEach(part => {
        const isSlotted = Object.values(state.l4Slotted).includes(part.id);
        const isSel = state.l4SelectedPart === part.id;
        const div = document.createElement('div');
        div.className = `sort-chip ${isSlotted ? 'slotted' : ''} ${isSel ? 'selected' : ''}`;
        div.dataset.partId = part.id;
        div.innerHTML = `<div class="sort-chip-title">${part.title}</div><div class="sort-chip-desc">${part.desc}</div>`;
        div.onclick = () => {
            if (isSlotted || state.l4SortDone) return;
            sound.playClick();
            state.l4SelectedPart = (state.l4SelectedPart === part.id) ? null : part.id;
            renderLab4Sort();
        };
        pool.appendChild(div);
    });

    grid.innerHTML = '';
    state.l4SlotsOrder.forEach(slot => {
        const pid = state.l4Slotted[slot.id];
        const part = LAB4_PARTS.find(p => p.id === pid);
        const card = document.createElement('div');
        card.className = `sort-slot ${state.l4SelectedPart ? 'target' : ''}`;
        card.id = `l4-slot-${slot.id}`;
        card.innerHTML = `
            <div class="slot-head"><span class="slot-name">${slot.name}</span><span class="slot-hint">${slot.hint}</span></div>
            <div class="slot-drop ${part ? 'filled' : ''}">${part ? `📌 ${part.title}` : 'ここにカードを配置'}</div>
        `;
        const drop = card.querySelector('.slot-drop');
        if (drop) {
            drop.onclick = () => {
                if (state.l4SortDone) return;
                if (!state.l4SelectedPart) {
                    if (state.l4Slotted[slot.id]) {
                        sound.playClick();
                        state.l4Slotted[slot.id] = null;
                        renderLab4Sort();
                    }
                    return;
                }
                sound.playClick();
                state.l4Slotted[slot.id] = state.l4SelectedPart;
                state.l4SelectedPart = null;
                renderLab4Sort();
            };
        }
        grid.appendChild(card);
    });

    const vBtn = document.getElementById('l4-verify-btn');
    if (vBtn) vBtn.disabled = !Object.values(state.l4Slotted).every(v => v !== null) || state.l4SortDone;
}

function verifyLab4Sort() {
    let allOk = true;
    LAB4_SLOTS.forEach(slot => {
        const part = LAB4_PARTS.find(p => p.id === state.l4Slotted[slot.id]);
        const card = document.getElementById(`l4-slot-${slot.id}`);
        if (part && part.match === slot.id) {
            if (card) card.className = 'sort-slot correct';
        } else {
            if (card) card.className = 'sort-slot wrong';
            allOk = false;
        }
    });
    const fb = document.getElementById('l4-sort-fb');
    if (allOk) {
        state.l4SortDone = true;
        sound.playUnlock();
        addTantoScore(2000, '💮 3種評価クリア！ +2000');
        const vBtn = document.getElementById('l4-verify-btn');
        if (vBtn) vBtn.disabled = true;
        if (fb) { fb.className = 'inline-fb show ok'; fb.innerHTML = '✅ <strong>CLEAR条件 ② 達成！</strong> 3種の評価を使い分け、結果が悪ければ「代替案」でPDCAを回し直すのが鉄則タコ！'; }
        updateLab4Missions();
    } else {
        sound.playAlert();
        showTantoStamp('💦 ざんねん！もう一回！', true);
        if (fb) { fb.className = 'inline-fb show ng'; fb.innerHTML = '❌ <strong>惜しいタコ！</strong> 赤い枠のカードをタップして外し、誰が評価するか確認して入れ替えよう！'; }
    }
}

function updateLab4Missions() {
    const m1 = document.getElementById('l4-m1');
    const m2 = document.getElementById('l4-m2');
    const msg = document.getElementById('l4-footer-msg');
    const nxt = document.getElementById('l4-next-btn');

    if (m1) { m1.classList.toggle('done', state.l4GanttDone); const ic = m1.querySelector('.m-icon'); if (ic) ic.textContent = state.l4GanttDone ? '✅' : '⬜'; }
    if (m2) { m2.classList.toggle('done', state.l4SortDone); const ic = m2.querySelector('.m-icon'); if (ic) ic.textContent = state.l4SortDone ? '✅' : '⬜'; }

    const done = (state.l4GanttDone ? 1 : 0) + (state.l4SortDone ? 1 : 0);
    if (done === 2) {
        if (!state.l4Cleared) {
            state.l4Cleared = true;
            sound.playSuccess();
            showTantoStamp('💮 GAME 4 クリア！！');
        }
        if (msg) msg.innerHTML = '🎉 <strong>GAME 4 クリアタコ！</strong> 怪盗ギャップはすぐ目の前！FINAL CHASE（昇進試験8問）へ！';
        if (nxt) nxt.style.display = 'inline-block';
        state.completedStages.add(4);
        updateNav();
    } else if (msg) {
        msg.textContent = `🎯 進捗 (${done} / 2)：${!state.l4GanttDone ? 'STEP 1（ガントチャート修正）' : 'STEP 2（3種評価仕分け）'}を完了しよう！`;
    }
}

// ==========================================
// 7. FINAL CHASE (STAGE 5): 昇進試験8問 ＆ 怪盗追い詰めチェイスゲージ
// ==========================================
const EXAM_QUESTIONS = [
    {
        tag: '問題解決とPDCAサイクル（p.24）',
        text: '問題解決における「問題」の意味と、PDCAサイクルおよびフィードバックに関する記述として、最も適切なものはどれか。',
        opts: [
            '理想と現実の差を問題といい、評価結果を前段階へ戻して改善する。',
            '理想と現実が一致した状態を問題といい、一度実行したら評価は不要である。',
            'PDCAのCは計画変更を指し、前の段階へ戻さずに一方向へ進める。',
            'フィードバックとは、実行前の計画を誰にも共有せず秘密にすることである。'
        ],
        ans: 0,
        exp: '「あるべき姿（理想）と現実のギャップ」が問題！Plan→Do→Check（評価）→Act（改善）を回し、評価結果を戻すのがフィードバックです！'
    },
    {
        tag: 'PPDACサイクル（p.24）',
        text: 'データに基づいた政策立案（EBPM）などでも活用される「PPDACサイクル」の5段階の正しい順序はどれか。',
        opts: [
            'Problem → Plan → Data → Analysis → Conclusion',
            'Plan → Practice → Check → Action → Conclusion',
            'Problem → Data → Plan → Conclusion → Analysis',
            'Plan → Problem → Analysis → Data → Conclusion'
        ],
        ans: 0,
        exp: 'PPDACは Problem（問題）→ Plan（計画）→ Data（データ収集）→ Analysis（分析）→ Conclusion（結論）の5段階を繰り返します！'
    },
    {
        tag: 'ブレーンストーミング4原則（p.25）',
        text: '複数人で多様なアイデアを出し合う「ブレーンストーミング」の4原則（批判厳禁・自由奔放・質より量・結合改善）の運用として、誤っているものはどれか。',
        opts: [
            '現実味の薄い奇抜な意見はその場で批判して素早く却下する。',
            '完成度にこだわりすぎず、まず数多くのアイデアを出し合う。',
            '他人が出した2つのアイデアを組み合わせて新しい案へ発展させる。',
            '常識にとらわれない自由でユニークな発想を積極的に歓迎する。'
        ],
        ans: 0,
        exp: 'ブレーンストーミングの最重要ルールが「批判厳禁」！奇抜な意見も否定せず歓迎（自由奔放）することで、結合改善のタネが生まれます！'
    },
    {
        tag: '目標設定とKJ法（p.26）',
        text: '問題の明確化における「目標設定」と「KJ法」の説明として、最も適切なものはどれか。',
        opts: [
            '目標は数値で表せる実行可能なものとし、KJ法で付箋を分類・構造化する。',
            '目標はなるべく抽象的な表現にし、KJ法で奇抜な意見を1つずつ却下する。',
            '目標は達成不可能なほど高く設定し、KJ法で作業日程を横棒グラフにする。',
            '目標設定では現状把握を省略し、KJ法で個人情報を復元不能に加工する。'
        ],
        ans: 0,
        exp: '目標は「対象が明確」「実行可能」「数値で評価可能」が鉄則！また川喜田二郎考案の「KJ法」でアイデアをグループ化＆ラベル付けして整理します！'
    },
    {
        tag: 'フィールドワークと一次情報・二次情報（p.27）',
        text: '情報収集におけるフィールドワーク、一次情報、二次情報の関係についての記述として、正しいものはどれか。',
        opts: [
            '現地で直接観察や聞き取りをして得るオリジナルな情報を一次情報という。',
            '書籍やWebサイトですでにまとめられている統計記事を一次情報という。',
            'フィールドワークは自治体や相手先への事前相談なしで突然実施すべきである。',
            '一次情報よりも他人が要約した二次情報のほうが常に誤りが少なく正確である。'
        ],
        ans: 0,
        exp: '自分で直接調査・観察・体験して得た生の情報が「一次情報」、すでにまとめられた本やWebが「二次情報」です！事前準備と許諾も忘れずに！'
    },
    {
        tag: 'テキストマイニング＆フォルダ階層（2024進研模試型・p.28）',
        text: 'アンケートの自由記述文を分析する「テキストマイニング」と、収集データのフォルダ整理に関する記述として、正しいものはどれか。',
        opts: [
            '文章を単語へ区切って出現頻度や共起関係を調べ、ファイルは階層分類する。',
            '数値データだけを平均して棒グラフにし、全ファイルを1つのフォルダへ入れる。',
            '共有フォルダは全員が自由に削除できるようアクセス権を一切設定しない。',
            'テキストマイニングの図では、円の大きさが文章の文字数の少なさを表す。'
        ],
        ans: 0,
        exp: '2024進研模試の頻出型！テキストマイニングは単語の出現頻度（円の大きさ）や共起関係（線）を可視化し、共有フォルダには適切なアクセス権を設定します！'
    },
    {
        tag: 'ロジックツリー・MECE・トレードオフ（p.28〜29）',
        text: '論理的に課題を分解する際の「MECE」の考え方と、解決案の選定時に現れる「トレードオフ」の説明として正しいものはどれか。',
        opts: [
            'MECEは漏れなく重複なく整理する考え方で、トレードオフは相反関係を指す。',
            'MECEは重複を多く残して分類する考え方で、トレードオフは相乗効果を指す。',
            'MECEは日程を横棒で示す図を指し、トレードオフは合意形成のことを指す。',
            'MECEは作業を単独で進める手法で、トレードオフは費用が0円の状態を指す。'
        ],
        ans: 0,
        exp: 'MECE＝漏れなく（Collectively Exhaustive）・重複なく（Mutually Exclusive）！トレードオフ＝一方を改善すると他方が悪化する相反関係です！'
    },
    {
        tag: 'ガントチャート・合意形成・3つの評価（p.30〜31）',
        text: '実施計画で用いる「ガントチャート」「合意形成（コンセンサス）」と、実施後の評価に関する記述として、最も適切なものはどれか。',
        opts: [
            '縦軸に作業・横軸に時間を示すガントチャートを作り、外部評価も活用する。',
            '縦軸に金額・横軸に人数を示すガントチャートを作り、自己評価だけで終える。',
            '合意形成はリーダー1人で決定し、評価が悪くても代替案は検討してはならない。',
            '相互評価では仲の良い友人を必ず高評価にして、人間関係を最優先に採点する。'
        ],
        ans: 0,
        exp: 'ガントチャートは縦＝作業・横＝時間の工程管理表！ステークホルダーの合意形成と、自己・相互・外部の客観評価＆代替案検討が不可欠です！'
    }
];

const examState = {
    queue: [],
    ansSlots: [],
    pos: 0,
    wrongSet: new Set(),
    solvedSet: new Set(),
    correctInRun: 0,
    locked: false
};

function renderExamChaseTrack() {
    const track = document.getElementById('exam-chase-track');
    if (!track) return;
    track.innerHTML = '';
    const solved = examState.solvedSet.size;
    for (let i = 0; i <= 8; i++) {
        const cell = document.createElement('div');
        let cls = 'chase-cell';
        let icon = '⬜';
        let lbl = `Q${i + 1}`;
        if (i === 8) {
            if (solved >= 8) { cls += ' caught'; icon = '🏆'; lbl = '御用だ!'; }
            else { cls += ' thief'; icon = '🍆'; lbl = '怪盗'; }
        } else if (i === solved) {
            cls += ' detective'; icon = '🐙'; lbl = '探偵';
        } else if (i < solved) {
            cls += ' done'; icon = '💮'; lbl = `OK`;
        }
        cell.className = cls;
        cell.innerHTML = `<span>${icon}</span><small>${lbl}</small>`;
        track.appendChild(cell);
    }
}

function startExam(retryOnly = false) {
    examState.queue = retryOnly
        ? Array.from(examState.wrongSet).sort((a, b) => a - b)
        : EXAM_QUESTIONS.map((_, i) => i);
    examState.ansSlots = buildBalancedSlots(examState.queue.length, 4);
    examState.pos = 0;
    examState.correctInRun = 0;
    if (!retryOnly) {
        examState.wrongSet.clear();
        examState.solvedSet.clear();
    }

    const modeDesc = document.getElementById('exam-mode-desc');
    if (modeDesc) {
        modeDesc.textContent = retryOnly
            ? `🔁 誤答のみ再追跡モード（残り ${examState.queue.length} マス）！怪盗ギャップを追い詰めよう！`
            : '正解するたびにたこ焼き探偵が怪盗ギャップへ1マス接近！8問全問クリアで御用だ！';
    }
    const qA = document.getElementById('exam-question-area');
    const sA = document.getElementById('exam-summary-area');
    if (qA) qA.style.display = 'block';
    if (sA) sA.style.display = 'none';
    renderExamQ();
}

function buildExamVisual(qIdx) {
    if (qIdx === 0) {
        return `<svg viewBox="0 0 540 100" role="img" aria-label="PDCAサイクルとフィードバック図">
            <rect x="16" y="18" width="102" height="44" rx="8" fill="#1E3A8A" stroke="#38BDF8" stroke-width="1.8"/>
            <text x="67" y="38" font-size="12" font-weight="900" fill="#FFF" text-anchor="middle">P (計画)</text><text x="67" y="53" font-size="9.5" fill="#BAE6FD" text-anchor="middle">Plan</text>
            <line x1="118" y1="40" x2="146" y2="40" stroke="#FACC15" stroke-width="2.5"/><polygon points="144,35 154,40 144,45" fill="#FACC15"/>
            <rect x="154" y="18" width="102" height="44" rx="8" fill="#064E3B" stroke="#22C55E" stroke-width="1.8"/>
            <text x="205" y="38" font-size="12" font-weight="900" fill="#86EFAC" text-anchor="middle">D (実行)</text><text x="205" y="53" font-size="9.5" fill="#CBD5E1" text-anchor="middle">Do</text>
            <line x1="256" y1="40" x2="284" y2="40" stroke="#FACC15" stroke-width="2.5"/><polygon points="282,35 292,40 282,45" fill="#FACC15"/>
            <rect x="292" y="18" width="102" height="44" rx="8" fill="#713F12" stroke="#FACC15" stroke-width="2"/>
            <text x="343" y="38" font-size="12" font-weight="900" fill="#FEF08A" text-anchor="middle">C ( ? )</text><text x="343" y="53" font-size="9.5" fill="#FDE68A" text-anchor="middle">Check</text>
            <line x1="394" y1="40" x2="422" y2="40" stroke="#FACC15" stroke-width="2.5"/><polygon points="420,35 430,40 420,45" fill="#FACC15"/>
            <rect x="430" y="18" width="96" height="44" rx="8" fill="#4A044E" stroke="#F472B6" stroke-width="1.8"/>
            <text x="478" y="38" font-size="12" font-weight="900" fill="#F9A8D4" text-anchor="middle">A (改善)</text><text x="478" y="53" font-size="9.5" fill="#E2E8F0" text-anchor="middle">Act</text>
            <path d="M 478 62 L 478 82 L 67 82 L 67 66" fill="none" stroke="#38BDF8" stroke-width="2" stroke-dasharray="5 3"/>
            <polygon points="62,69 67,60 72,69" fill="#38BDF8"/>
            <text x="272" y="95" font-size="10.5" font-weight="800" fill="#7DD3FC" text-anchor="middle">評価結果を前段階へ戻す＝フィードバック</text>
        </svg>`;
    }
    if (qIdx === 1) {
        return `<svg viewBox="0 0 540 88" role="img" aria-label="PPDACサイクル5段階図">
            <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">PPDAC 5段階の循環（データ駆動の問題解決）</text>
            <rect x="12" y="28" width="88" height="44" rx="7" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/><text x="56" y="48" font-size="12" font-weight="900" fill="#7DD3FC" text-anchor="middle">①</text><text x="56" y="64" font-size="10" fill="#E2E8F0" text-anchor="middle">問題</text>
            <text x="108" y="54" font-size="12" fill="#FACC15" text-anchor="middle">→</text>
            <rect x="116" y="28" width="88" height="44" rx="7" fill="#1E293B" stroke="#22C55E" stroke-width="1.6"/><text x="160" y="48" font-size="12" font-weight="900" fill="#86EFAC" text-anchor="middle">②</text><text x="160" y="64" font-size="10" fill="#E2E8F0" text-anchor="middle">計画</text>
            <text x="212" y="54" font-size="12" fill="#FACC15" text-anchor="middle">→</text>
            <rect x="220" y="28" width="88" height="44" rx="7" fill="#1E293B" stroke="#FACC15" stroke-width="1.6"/><text x="264" y="48" font-size="12" font-weight="900" fill="#FEF08A" text-anchor="middle">③</text><text x="264" y="64" font-size="10" fill="#E2E8F0" text-anchor="middle">データ</text>
            <text x="316" y="54" font-size="12" fill="#FACC15" text-anchor="middle">→</text>
            <rect x="324" y="28" width="88" height="44" rx="7" fill="#1E293B" stroke="#F472B6" stroke-width="1.6"/><text x="368" y="48" font-size="12" font-weight="900" fill="#F9A8D4" text-anchor="middle">④</text><text x="368" y="64" font-size="10" fill="#E2E8F0" text-anchor="middle">分析</text>
            <text x="420" y="54" font-size="12" fill="#FACC15" text-anchor="middle">→</text>
            <rect x="428" y="28" width="98" height="44" rx="7" fill="#1E293B" stroke="#A78BFA" stroke-width="1.6"/><text x="477" y="48" font-size="12" font-weight="900" fill="#DDD6FE" text-anchor="middle">⑤</text><text x="477" y="64" font-size="10" fill="#E2E8F0" text-anchor="middle">結論</text>
        </svg>`;
    }
    if (qIdx === 2) {
        return `<svg viewBox="0 0 540 82" role="img" aria-label="ブレーンストーミング4原則カード図">
            <rect x="12" y="14" width="122" height="54" rx="8" fill="#1E293B" stroke="#FACC15" stroke-width="1.6"/><text x="73" y="38" font-size="12" font-weight="900" fill="#FEF08A" text-anchor="middle">① 批判厳禁</text><text x="73" y="55" font-size="9.5" fill="#CBD5E1" text-anchor="middle">否定せず受け止める</text>
            <rect x="143" y="14" width="122" height="54" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/><text x="204" y="38" font-size="12" font-weight="900" fill="#7DD3FC" text-anchor="middle">② 自由奔放</text><text x="204" y="55" font-size="9.5" fill="#CBD5E1" text-anchor="middle">奇抜な発想も歓迎</text>
            <rect x="274" y="14" width="122" height="54" rx="8" fill="#1E293B" stroke="#22C55E" stroke-width="1.6"/><text x="335" y="38" font-size="12" font-weight="900" fill="#86EFAC" text-anchor="middle">③ 質より量</text><text x="335" y="55" font-size="9.5" fill="#CBD5E1" text-anchor="middle">たくさん案を出す</text>
            <rect x="405" y="14" width="123" height="54" rx="8" fill="#1E293B" stroke="#F472B6" stroke-width="1.6"/><text x="466" y="38" font-size="12" font-weight="900" fill="#F9A8D4" text-anchor="middle">④ 結合改善</text><text x="466" y="55" font-size="9.5" fill="#CBD5E1" text-anchor="middle">案同士を合体進化</text>
        </svg>`;
    }
    if (qIdx === 3) {
        return `<svg viewBox="0 0 540 100" role="img" aria-label="KJ法による付箋グループ化図">
            <rect x="14" y="14" width="180" height="72" rx="8" fill="#1E293B" stroke="#64748B" stroke-width="1.5"/>
            <text x="104" y="30" font-size="10.5" font-weight="900" fill="#CBD5E1" text-anchor="middle">バラバラの意見付箋</text>
            <rect x="28" y="38" width="44" height="18" fill="#FDE047" rx="2"/><rect x="82" y="46" width="44" height="18" fill="#F9A8D4" rx="2"/>
            <rect x="134" y="36" width="44" height="18" fill="#7DD3FC" rx="2"/><rect x="42" y="62" width="44" height="18" fill="#86EFAC" rx="2"/>
            <line x1="200" y1="50" x2="238" y2="50" stroke="#FACC15" stroke-width="3"/><polygon points="236,44 246,50 236,56" fill="#FACC15"/>
            <rect x="250" y="14" width="276" height="72" rx="8" fill="#0A145A" stroke="#FACC15" stroke-width="1.8"/>
            <text x="388" y="30" font-size="10.5" font-weight="900" fill="#FEF08A" text-anchor="middle">グループ化・見出し付け（KJ法）</text>
            <rect x="266" y="38" width="110" height="38" rx="6" fill="#1E293B" stroke="#38BDF8" stroke-width="1.4"/><text x="321" y="61" font-size="10" font-weight="800" fill="#7DD3FC" text-anchor="middle">設備グループ</text>
            <rect x="394" y="38" width="114" height="38" rx="6" fill="#1E293B" stroke="#F472B6" stroke-width="1.4"/><text x="451" y="61" font-size="10" font-weight="800" fill="#F9A8D4" text-anchor="middle">時間・運営群</text>
        </svg>`;
    }
    if (qIdx === 4) {
        return `<svg viewBox="0 0 540 94" role="img" aria-label="一次情報と二次情報の比較図">
            <rect x="14" y="14" width="246" height="66" rx="8" fill="#1E293B" stroke="#22C55E" stroke-width="1.8"/>
            <text x="137" y="38" font-size="12" font-weight="900" fill="#86EFAC" text-anchor="middle">現地で直接観察・聞き取り</text>
            <text x="137" y="60" font-size="10.5" fill="#E2E8F0" text-anchor="middle">自分で集めた生データ → [ ? 情報 ]</text>
            <rect x="280" y="14" width="246" height="66" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.8"/>
            <text x="403" y="38" font-size="12" font-weight="900" fill="#7DD3FC" text-anchor="middle">書籍・Webの既存統計記事</text>
            <text x="403" y="60" font-size="10.5" fill="#E2E8F0" text-anchor="middle">他者が整理した資料 → [ ? 情報 ]</text>
        </svg>`;
    }
    if (qIdx === 5) {
        return `<svg viewBox="0 0 540 110" role="img" aria-label="テキストマイニング共起ネットワーク図">
            <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">共起ネットワーク図の例（自由記述アンケート分析）</text>
            <line x1="150" y1="62" x2="256" y2="54" stroke="#94A3B8" stroke-width="3"/>
            <line x1="256" y1="54" x2="368" y2="42" stroke="#94A3B8" stroke-width="2"/>
            <line x1="256" y1="54" x2="342" y2="82" stroke="#94A3B8" stroke-width="2"/>
            <circle cx="150" cy="62" r="24" fill="#1D4ED8" stroke="#38BDF8" stroke-width="2"/><text x="150" y="66" font-size="11" font-weight="900" fill="#FFF" text-anchor="middle">開館</text>
            <circle cx="256" cy="54" r="30" fill="#7E22CE" stroke="#F472B6" stroke-width="2"/><text x="256" y="58" font-size="11" font-weight="900" fill="#FFF" text-anchor="middle">放課後</text>
            <circle cx="368" cy="42" r="18" fill="#0F766E" stroke="#22C55E" stroke-width="2"/><text x="368" y="46" font-size="10" font-weight="900" fill="#FFF" text-anchor="middle">延長</text>
            <circle cx="342" cy="82" r="16" fill="#B45309" stroke="#FACC15" stroke-width="2"/><text x="342" y="86" font-size="10" font-weight="900" fill="#FFF" text-anchor="middle">自習</text>
            <text x="456" y="54" font-size="10" fill="#FDE68A" text-anchor="middle">円の大＝？</text>
            <text x="456" y="72" font-size="10" fill="#CBD5E1" text-anchor="middle">線＝同時出現</text>
        </svg>`;
    }
    if (qIdx === 6) {
        return `<svg viewBox="0 0 540 100" role="img" aria-label="MECE整理とトレードオフ天秤図">
            <rect x="14" y="12" width="246" height="76" rx="8" fill="#1E293B" stroke="#22C55E" stroke-width="1.8"/>
            <text x="137" y="30" font-size="11" font-weight="900" fill="#86EFAC" text-anchor="middle">MECE のイメージ</text>
            <rect x="40" y="40" width="90" height="34" rx="5" fill="#064E3B" stroke="#22C55E"/><text x="85" y="61" font-size="10" font-weight="800" fill="#FFF" text-anchor="middle">区分A</text>
            <rect x="140" y="40" width="90" height="34" rx="5" fill="#1E3A8A" stroke="#38BDF8"/><text x="185" y="61" font-size="10" font-weight="800" fill="#FFF" text-anchor="middle">区分B</text>
            <rect x="280" y="12" width="246" height="76" rx="8" fill="#1E293B" stroke="#F472B6" stroke-width="1.8"/>
            <text x="403" y="30" font-size="11" font-weight="900" fill="#F9A8D4" text-anchor="middle">トレードオフの関係</text>
            <line x1="330" y1="62" x2="476" y2="46" stroke="#FACC15" stroke-width="3"/>
            <polygon points="403,56 391,78 415,78" fill="#64748B"/>
            <text x="342" y="53" font-size="10" font-weight="800" fill="#86EFAC" text-anchor="middle">品質UP</text>
            <text x="462" y="39" font-size="10" font-weight="800" fill="#FCA5A5" text-anchor="middle">費用増</text>
        </svg>`;
    }
    return `<svg viewBox="0 0 540 108" role="img" aria-label="ガントチャート工程管理表の見本図">
        <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">ガントチャート見本（縦軸：作業 / 横軸：日程）</text>
        <line x1="90" y1="26" x2="90" y2="96" stroke="#64748B" stroke-width="1.5"/>
        <line x1="90" y1="96" x2="516" y2="96" stroke="#64748B" stroke-width="1.5"/>
        <text x="82" y="44" font-size="10.5" fill="#E2E8F0" text-anchor="end">調査</text><rect x="98" y="32" width="120" height="16" rx="4" fill="#38BDF8"/>
        <text x="82" y="66" font-size="10.5" fill="#E2E8F0" text-anchor="end">試作</text><rect x="200" y="54" width="170" height="16" rx="4" fill="#FACC15"/>
        <text x="82" y="88" font-size="10.5" fill="#E2E8F0" text-anchor="end">評価</text><rect x="360" y="76" width="130" height="16" rx="4" fill="#22C55E"/>
        <text x="140" y="106" font-size="9.5" fill="#94A3B8" text-anchor="middle">1週目</text><text x="275" y="106" font-size="9.5" fill="#94A3B8" text-anchor="middle">2週目</text><text x="415" y="106" font-size="9.5" fill="#94A3B8" text-anchor="middle">3週目</text>
    </svg>`;
}

function renderExamQ() {
    const qIdx = examState.queue[examState.pos];
    const q = EXAM_QUESTIONS[qIdx];
    if (!q) return;
    examState.locked = false;
    renderExamChaseTrack();

    const progEl = document.getElementById('exam-progress-text');
    const scoreEl = document.getElementById('exam-score-text');
    const tagEl = document.getElementById('exam-q-tag');
    const textEl = document.getElementById('exam-q-text');
    const fbEl = document.getElementById('exam-q-feedback');
    const nextRow = document.getElementById('exam-next-row');
    const optsEl = document.getElementById('exam-q-opts');

    if (progEl) progEl.textContent = `第 ${examState.pos + 1} 問 / 全 ${examState.queue.length} 問`;
    if (scoreEl) scoreEl.textContent = `今回正解：${examState.correctInRun} / ${examState.queue.length}`;
    if (tagEl) tagEl.textContent = `Q${qIdx + 1}：${q.tag}`;
    if (textEl) textEl.textContent = q.text;
    if (textEl && textEl.parentNode) {
        let visEl = document.getElementById('exam-q-visual');
        if (!visEl) {
            visEl = document.createElement('div');
            visEl.id = 'exam-q-visual';
            visEl.className = 'exam-q-visual';
            textEl.insertAdjacentElement('afterend', visEl);
        }
        visEl.innerHTML = buildExamVisual(qIdx);
    }
    if (fbEl) { fbEl.className = 'exam-feedback-box'; fbEl.innerHTML = ''; }
    if (nextRow) nextRow.style.display = 'none';
    if (!optsEl) return;
    optsEl.innerHTML = '';

    const targetSlot = examState.ansSlots[examState.pos] ?? Math.floor(Math.random() * q.opts.length);
    const { ordered, ansIdx } = buildBalancedExamOptions(q, targetSlot);

    ordered.forEach((txt, oIdx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'exam-opt-btn';
        b.textContent = `${oIdx + 1}. ${txt}`;
        b.addEventListener('click', () => {
            if (examState.locked) return;
            examState.locked = true;
            const isOk = oIdx === ansIdx;
            optsEl.querySelectorAll('button').forEach((x, i) => {
                x.disabled = true;
                if (i === ansIdx) x.classList.add('correct');
                else if (i === oIdx && !isOk) x.classList.add('wrong');
            });

            if (isOk) {
                examState.correctInRun++;
                examState.wrongSet.delete(qIdx);
                examState.solvedSet.add(qIdx);
                sound.playSuccess();
                addTantoScore(1500, '💮 1マス接近！ +1500');
                if (fbEl) { fbEl.innerHTML = `✅ <strong>正解！</strong> ${q.exp}`; fbEl.className = 'exam-feedback-box show ok'; }
            } else {
                examState.wrongSet.add(qIdx);
                sound.playAlert();
                showTantoStamp('💦 ざんねん！逃げられた！', true);
                if (fbEl) { fbEl.innerHTML = `❌ <strong>不正解！</strong> ${q.exp}`; fbEl.className = 'exam-feedback-box show ng'; }
            }

            renderExamChaseTrack();
            if (scoreEl) scoreEl.textContent = `今回正解：${examState.correctInRun} / ${examState.queue.length}`;
            const nxt = document.getElementById('btn-exam-next');
            if (nxt) nxt.textContent = examState.pos < examState.queue.length - 1 ? '次の追跡へ →' : '採点結果を見る →';
            if (nextRow) nextRow.style.display = 'flex';
        });
        optsEl.appendChild(b);
    });
}

function nextExamQuestion() {
    sound.playClick();
    examState.pos++;
    if (examState.pos < examState.queue.length) renderExamQ();
    else finishExamRun();
}

function finishExamRun() {
    const qA = document.getElementById('exam-question-area');
    const sA = document.getElementById('exam-summary-area');
    if (qA) qA.style.display = 'none';
    if (sA) sA.style.display = 'block';
    renderExamChaseTrack();

    state.completedStages.add(5);
    updateNav();

    const remain = examState.wrongSet.size;
    const titleEl = document.getElementById('exam-summary-title');
    const descEl = document.getElementById('exam-summary-desc');
    const btns = document.getElementById('exam-summary-btns');
    if (!btns) return;
    btns.innerHTML = '';

    if (remain === 0) {
        state.examPerfect = true;
        sound.playFanfare();
        showTantoStamp('🏆 怪盗ギャップ確保！！');
        if (titleEl) titleEl.textContent = '🎉 怪盗ギャップ御用だ！全8問完全制覇！';
        if (descEl) descEl.textContent = '第1章（p.24〜p.31）の問題解決プロセス・発想法・整理分析・工程管理と評価を完全攻略したタコ！認定証を受け取ろう！';
        const goClear = document.createElement('button');
        goClear.type = 'button';
        goClear.className = 'btn-primary guide-glow';
        goClear.textContent = '🏆 認定証＆あいことばを見る →';
        goClear.onclick = () => goToStage('clear');
        btns.appendChild(goClear);
    } else {
        sound.playClick();
        if (titleEl) titleEl.textContent = `📊 結果：今回 ${examState.correctInRun} / ${examState.queue.length} 問正解（残り ${remain} マス）`;
        if (descEl) descEl.textContent = `間違えた ${remain} 問だけを再追跡して怪盗を確保しよう！（このまま認定証へ進むこともできます）`;

        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'btn-primary guide-glow';
        retryBtn.textContent = `🔥 間違えた ${remain} 問だけ再追跡する！`;
        retryBtn.onclick = () => { sound.playClick(); startExam(true); };
        btns.appendChild(retryBtn);

        const skipBtn = document.createElement('button');
        skipBtn.type = 'button';
        skipBtn.className = 'btn-outline';
        skipBtn.textContent = 'このまま認定証＆あいことばへ →';
        skipBtn.onclick = () => goToStage('clear');
        btns.appendChild(skipBtn);
    }
}

// ==========================================
// 8. クリア画面＆合言葉コピー
// ==========================================
function initClear() {
    sound.playFanfare();
    const st = document.getElementById('clear-exam-stamp');
    if (st) st.textContent = state.examPerfect ? '全8問満点制覇！' : `8問中 ${8 - examState.wrongSet.size}問クリア`;
    const sc = document.getElementById('clear-tanto-score');
    const bd = document.getElementById('clear-tanto-board');
    const rk = document.getElementById('clear-tanto-rank');
    if (sc) sc.textContent = String(state.score).padStart(6, '0');
    if (bd) bd.textContent = `${state.completedStages.size} / 5 マス`;
    if (rk) rk.textContent = (state.examPerfect && state.completedStages.size === 5) ? '名探偵SSS' : '名探偵S';
}

function copyPasscode() {
    const el = document.getElementById('passcode-text');
    const code = el ? el.textContent : '';
    const done = () => {
        sound.playSuccess();
        const m = document.getElementById('copy-msg');
        if (m) { m.style.display = 'block'; setTimeout(() => { m.style.display = 'none'; }, 3000); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(done).catch(() => fallbackCopy(code, done));
    } else {
        fallbackCopy(code, done);
    }
}

function fallbackCopy(text, cb) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); if (cb) cb(); } catch (e) {}
    document.body.removeChild(ta);
}

// ==========================================
// 9. 虎の巻モーダル（p.24〜p.31 4タブ）
// ==========================================
let toraModal = null;
function openToraModal(tabIdx = 0) { if (toraModal) toraModal.open(tabIdx); }

window.addEventListener('DOMContentLoaded', () => {
    const btnBgm = document.getElementById('btn-bgm');
    const btnSe = document.getElementById('btn-se');
    const btnHome = document.getElementById('btn-home');
    const btnTora = document.getElementById('btn-tora');

    if (btnBgm) btnBgm.addEventListener('click', () => sound.toggleBgm());
    if (btnSe) btnSe.addEventListener('click', () => sound.toggleSe());
    if (btnHome) btnHome.addEventListener('click', () => jumpToStage(0));

    if (window.LegoUI) {
        toraModal = window.LegoUI.createToraModal({
            modalId: 'tako-tora-modal',
            title: '📘 たこ焼き探偵の虎の巻（第1章 p.24〜p.31 要点）',
            soundEngine: sound,
            tabs: [
                {
                    label: '1. PDCA・ブレスト',
                    html: `
                        <h4>🔄 問題解決サイクル ＆ ブレーンストーミング（p.24〜25）</h4>
                        <ul>
                            <li><strong>問題：</strong>「あるべき姿（理想）」と「現実」のギャップ。</li>
                            <li><strong>PDCAサイクル：</strong>Plan（計画）→ Do（実行）→ Check（評価）→ Act（改善）。評価を前段階へ戻すのが<strong>フィードバック</strong>。</li>
                            <li><strong>PPDACサイクル：</strong>Problem→Plan→Data→Analysis→Conclusion（EBPMで活用）。</li>
                            <li><strong>ブレーンストーミング4原則：</strong>①批判厳禁 ②自由奔放 ③質より量 ④結合改善。</li>
                        </ul>
                    `
                },
                {
                    label: '2. KJ法・一次情報',
                    html: `
                        <h4>🗂️ 目標設定・KJ法・フィールドワーク（p.26〜27）</h4>
                        <ul>
                            <li><strong>望ましい目標：</strong>対象が明確／全員が同じ理解／実行可能／<strong>数値で表される</strong>。</li>
                            <li><strong>KJ法（川喜田二郎）：</strong>アイデアを付箋へ書き、似たもの同士をグループ化・ラベル付けして構造化する手法。</li>
                            <li><strong>一次情報 vs 二次情報：</strong>フィールドワークで直接得るオリジナル情報が<strong>一次情報</strong>、書籍・Web等にまとめられたものが<strong>二次情報</strong>。</li>
                        </ul>
                    `
                },
                {
                    label: '3. MECE・分析手法',
                    html: `
                        <h4>🌳 フォルダ階層・テキストマイニング・MECE・トレードオフ（p.28〜29）</h4>
                        <ul>
                            <li><strong>テキストマイニング：</strong>自由記述文章を単語へ分解し、出現頻度（円の大きさ）や共起関係（線）を可視化分析。</li>
                            <li><strong>ロジックツリー ＆ MECE：</strong>漏れなく・重複なく課題を樹形分解。</li>
                            <li><strong>トレードオフ：</strong>一方を改善すると他方が悪化する相反関係（メリット・デメリット表で比較）。</li>
                        </ul>
                    `
                },
                {
                    label: '4. ガント・3種評価',
                    html: `
                        <h4>📅 ガントチャート・合意形成・3つの評価（p.30〜31）</h4>
                        <table class="tora-tbl">
                            <tr><th>用語</th><th>ポイント</th></tr>
                            <tr><td><strong>ガントチャート</strong></td><td>縦軸に作業内容、横軸に時間（日付）を配置した工程管理表。</td></tr>
                            <tr><td><strong>合意形成（コンセンサス）</strong></td><td>利害関係者（ステークホルダー）の相互意見一致を図ること。</td></tr>
                            <tr><td><strong>自己 / 相互 / 外部評価</strong></td><td>自分自身／仲間同士／第三者・専門家による評価。悪ければ<strong>代替案</strong>を検討！</td></tr>
                        </table>
                    `
                }
            ]
        });
    }

    if (btnTora) btnTora.addEventListener('click', () => openToraModal(0));
    updateNav();
    updateTantoBoard();
});
