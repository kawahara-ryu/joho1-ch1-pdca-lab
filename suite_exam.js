/**
 * たこ焼き探偵のPDCA問題解決ラボ — 共通テスト実戦演習＆全マシマシ (suite_exam.js)
 */
(function () {
    if (typeof LegoSuite === 'undefined') return;
    const sfx = (typeof LegoSoundEngine !== 'undefined') ? new LegoSoundEngine() : { playClick() {}, playSuccess() {}, playHarisen() {} };
    let bonusScore = 0;

    const suite = LegoSuite.create({
        appId: 'ch1-pdca',
        appTitle: 'たこ焼き探偵のPDCA問題解決ラボ',
        unitTitle: '問題解決・PDCA・PPDAC＆要因分析',
        shortUnit: '問題解決',
        chapter: 1,
        charName: 'たこ焼き探偵＆ちくわ助手',
        mascotSrc: './avatar_tako.svg',
        mascotQuote: 'PDCAは回してフィードバック！ブレストは「批判厳禁」で量を稼ぐのが鉄則ダコ！',
        passcode: '結合改善でちくわとたこ焼きを合体させてPDCAを回す探偵',
        sound: sfx,
        getScore: () => bonusScore,
        addScore: (pts) => { bonusScore += pts; },
        jobLadder: [
            { minScore: 0, title: '時給1,100円 屋台見習い探偵' },
            { minScore: 800, title: 'ブレスト書記主任' },
            { minScore: 1800, title: 'PPDAC分析警部' },
            { minScore: 3000, title: '名誉コタツ名探偵長' }
        ],
        epithets: ['理想と現実の差を見抜く名探偵', '批判厳禁の結合改善マスター', '魚の骨で真因を突く分析官'],
        cramFormulas: [
            { head: '① 問題とPDCAサイクル', body: '問題＝理想と現実のギャップ！ Plan(計画)→Do(実行)→Check(評価)→Act(改善)＋フィードバック！' },
            { head: '② PPDACサイクル（データ活用）', body: 'Problem(問題)→Plan(計画)→Data(収集)→Analysis(分析)→Conclusion(結論)！' },
            { head: '③ 発散技法 vs 収束技法', body: '発散＝ブレスト(4原則:批判厳禁・自由奔放・質より量・結合改善) ／ 収束＝KJ法・マトリクス法！' },
            { head: '④ 要因分析＆意思決定', body: '特性要因図(魚の骨)＝原因掘り下げ ／ SWOT＝強み・弱み(内部)と機会・脅威(外部)！' }
        ],
        diagnoseMistake: (q, txt) => {
            if (txt.includes('批判') || txt.includes('却下')) {
                return { id: 'bs_rule', name: 'ブレスト批判うっかり症候群', tip: 'ブレーンストーミングの最重要原則は「批判厳禁」！奇抜な案ほど歓迎して結合改善へつなぐ！' };
            }
            if (txt.includes('Plan → Practice') || txt.includes('Data → Plan')) {
                return { id: 'ppdac_ord', name: 'PPDAC順序ごっちゃ症候群', tip: 'Problem(問題)→Plan(計画)→Data(収集)→Analysis(分析)→Conclusion(結論)の順！' };
            }
            return { id: 'pdca_core', name: '問題解決ツール混同症候群', tip: '「発散(広げる)＝ブレスト」「収束(まとめる)＝KJ法」「原因分析＝特性要因図」を図で整理しよう！' };
        },
        problemSets: [
            {
                shortName: '類題1（基本）：PDCA・PPDAC＆発散/収束アイデア技法',
                badge: 'サイクル図・分類表付き（全7空欄）',
                rescueSteps: [
                    { head: 'STEP 1：PDCAとPPDAC', body: 'PDCA＝Plan→Do→<b>Check</b>→Act。PPDAC＝Problem→Plan→<b>Data</b>→Analysis→Conclusion！' },
                    { head: 'STEP 2：ブレスト4原則', body: '①<b>批判厳禁</b> ②自由奔放 ③質より量 ④<b>結合改善</b>！' },
                    { head: 'STEP 3：発散と収束', body: '意見を出しまくる＝発散（ブレスト）、付箋をグループ化してまとめる＝収束（<b>KJ法</b>）！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        情報社会における問題解決では、まず「あるべき姿（理想）」と「現状（現実）」の差を <span class="ls-blank-chip" id="ls-chip-0">ア</span> として明確に定義する。解決策を継続的に改善する枠組みが <strong>図1</strong> の PDCAサイクルであり、評価結果を前段階へ戻して計画を修正する仕組みを <span class="ls-blank-chip" id="ls-chip-1">イ</span> という。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">🔄 図1：PDCAサイクル vs データ駆動型 PPDACサイクル 比較図</div>
                        <div class="ls-img-figure">
                            <img src="./hero_detective.svg" alt="たこ焼き探偵の捜査ボード" class="ls-img-thumb">
                            <div class="ls-svg-dark">
                                <svg viewBox="0 0 360 96" role="img" aria-label="PDCAとPPDACサイクル図">
                                    <rect x="6" y="8" width="162" height="80" rx="7" fill="#0F172A" stroke="#38BDF8" stroke-width="1.5"/>
                                    <text x="87" y="23" fill="#A5F3FC" font-size="9.5" font-weight="900" text-anchor="middle">PDCAサイクル（改善循環）</text>
                                    <text x="87" y="46" fill="#FEF08A" font-family="JetBrains Mono" font-size="11" font-weight="900" text-anchor="middle">P(計画) → D(実行)</text>
                                    <text x="87" y="64" fill="#6EE7B7" font-family="JetBrains Mono" font-size="11" font-weight="900" text-anchor="middle">A(改善) ← C(［ウ］)</text>
                                    <text x="87" y="80" fill="#FECDD3" font-size="8.5" font-weight="800" text-anchor="middle">↻ 評価を戻す ＝ ［イ］</text>

                                    <rect x="178" y="8" width="176" height="80" rx="7" fill="#0F172A" stroke="#FACC15" stroke-width="1.5"/>
                                    <text x="266" y="23" fill="#FEF08A" font-size="9.5" font-weight="900" text-anchor="middle">PPDACサイクル（統計的問題解決）</text>
                                    <text x="266" y="45" fill="#FFFFFF" font-family="JetBrains Mono" font-size="9.5" font-weight="900" text-anchor="middle">Problem → Plan → Data</text>
                                    <text x="266" y="64" fill="#34D399" font-family="JetBrains Mono" font-size="9.5" font-weight="900" text-anchor="middle">→ Analysis → Conclusion</text>
                                    <text x="266" y="80" fill="#CBD5E1" font-size="8.5" font-weight="800" text-anchor="middle">順序：［エ］（EBPMで活用）</text>
                                </svg>
                            </div>
                        </div>
                    </div>

                    <p class="ls-passage-text">
                        PDCAの「C（Check）」は実行結果の <span class="ls-blank-chip" id="ls-chip-2">ウ</span> を担う。一方、統計データを用いて客観的に結論を導く PPDACサイクルの正しい5段階の順序は <span class="ls-blank-chip" id="ls-chip-3">エ</span> である。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">💡 表1：問題解決で使う「発散技法」と「収束技法」の整理表</div>
                        <table class="ls-table">
                            <thead><tr><th>区分</th><th>代表技法</th><th>主なルール・目的</th></tr></thead>
                            <tbody>
                                <tr><td><b>発散技法</b></td><td>ブレーンストーミング</td><td>4原則：［オ］・自由奔放・質より量・［カ］</td></tr>
                                <tr><td><b>収束技法</b></td><td class="hl-blank">［キ］</td><td>付箋に書いた多数の意見をグループ分け・図解して統合</td></tr>
                            </tbody>
                        </table>
                    </div>

                    <p class="ls-passage-text">
                        <strong>表1</strong>のブレーンストーミングでは、他人の意見を否定しない <span class="ls-blank-chip" id="ls-chip-4">オ</span> や、2つの案を掛け合わせて新案を生む <span class="ls-blank-chip" id="ls-chip-5">カ</span> が重要である。こうして出した大量の付箋を仲間分けして構造化する収束技法を <span class="ls-blank-chip" id="ls-chip-6">キ</span> という。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：理想と現実のギャップとして定義されるもの', opts: ['問題', '仮説', 'モデル', '規約'], ans: 0, hint: '「あるべき姿」と「現状」の差を問題解決の出発点として何と呼ぶ？', exp: '理想と現実のギャップを明確にしたものを<strong>問題</strong>といいます。' },
                    { label: 'イ', title: '空欄［イ］：評価結果を前段階へ戻して修正する仕組み', opts: ['フィードバック', 'ブレーンストーム', 'クラウドファンディング', 'スクレイピング'], ans: 0, hint: '結果を後ろから前へ「帰還（Feed Back）」させて改善につなぐ！', exp: '評価結果を前段階に戻して計画や実行を改善する仕組みを<strong>フィードバック</strong>といいます。' },
                    { label: 'ウ', title: '空欄［ウ］：PDCAサイクルの「C（Check）」が担う工程', opts: ['評価・検証', '計画・立案', '仮説・削除', '予算・廃止'], ans: 0, hint: 'Plan(計画)→Do(実行)の次！うまくいったかをチェックする工程は？', exp: 'PDCAのC（Check）は実行結果を振り返る<strong>評価・検証</strong>です。' },
                    { label: 'エ', title: '空欄［エ］：PPDACサイクル5段階の正しい順序', opts: ['Problem→Plan→Data→Analysis→Conclusion', 'Plan→Practice→Check→Action→Conclusion', 'Problem→Data→Plan→Conclusion→Analysis', 'Plan→Problem→Analysis→Data→Conclusion'], ans: 0, hint: '問題(P)→計画(P)→データ(D)→分析(A)→結論(C)の順！', exp: '<strong>Problem → Plan → Data → Analysis → Conclusion</strong> の5段階です。' },
                    { label: 'オ', title: '空欄［オ］：ブレーンストーミング4原則の最重要ルール', opts: ['批判厳禁', '多数決優先', '質のみ重視', '発言制限'], ans: 0, hint: '奇抜な意見が出ても「そんなの無理！」と否定しないルール！', exp: '他人の意見を否定しない<strong>批判厳禁</strong>により自由な発想を引き出します。' },
                    { label: 'カ', title: '空欄［カ］：他人のアイデア同士を掛け合わせる原則', opts: ['結合改善', '単独完結', '即時却下', '均等分配'], ans: 0, hint: '「たこ焼き」＋「ちくわ」のように2つの案をくっつけて進化させる原則！', exp: '複数案を組み合わせて新しい案へ発展させる原則が<strong>結合改善</strong>です。' },
                    { label: 'キ', title: '空欄［キ］：付箋の意見をグループ分けして統合する収束技法', opts: ['KJ法', '二分探索法', 'バブル法', '公開鍵法'], ans: 0, hint: '考案者・川喜田二郎氏のイニシャル2文字がついた超定番の収束技法！', exp: '付箋のカードをグルーピング・図解化してまとめる収束技法を<strong>KJ法</strong>といいます。' }
                ]
            },
            {
                shortName: '類題2（応用）：特性要因図・SWOT＆重み付き意思決定表',
                badge: '魚の骨SVG・SWOT表・得点計算（全6空欄）',
                rescueSteps: [
                    { head: 'STEP 1：特性要因図(魚の骨)', body: '右端に「結果（問題）」、枝に「原因（要因）」を掘り下げて真因を特定する図！' },
                    { head: 'STEP 2：SWOTの内部vs外部', body: '<b>内部環境</b>＝S(強み)・W(弱み) ／ <b>外部環境</b>＝O(機会)・T(脅威)！' },
                    { head: 'STEP 3：重み付きマトリクス計算', body: '各評価項目の「点数 × 重み」を足し合わせて合計点が最高の案を選ぶ！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        たこ焼き屋台の売上低下の原因を探るため、<strong>図1</strong>のように結果（特性）に対する原因（要因）を骨組み状に整理する <span class="ls-blank-chip" id="ls-chip-0">ア</span> を作成した。また、屋台の経営環境を内部要因と外部要因に分けて整理する <strong>表1</strong> の分析手法を <span class="ls-blank-chip" id="ls-chip-1">イ</span> という。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">🐟 図1：特性要因図（魚の骨） ＆ 表1：SWOT分析マトリクス</div>
                        <div class="ls-fig-grid2">
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">図1：原因掘り下げ図（［ア］）</div>
                                <div class="ls-svg-dark">
                                    <svg viewBox="0 0 210 100" role="img" aria-label="特性要因図（魚の骨）">
                                        <line x1="12" y1="50" x2="146" y2="50" stroke="#38BDF8" stroke-width="2.5"/>
                                        <rect x="146" y="34" width="58" height="32" rx="6" fill="rgba(251,113,133,0.25)" stroke="#FB7185" stroke-width="1.6"/>
                                        <text x="175" y="48" fill="#FECDD3" font-size="8.5" font-weight="900" text-anchor="middle">結果(特性)</text>
                                        <text x="175" y="60" fill="#FFF" font-size="8.5" font-weight="900" text-anchor="middle">売上低下</text>
                                        <line x1="50" y1="16" x2="72" y2="50" stroke="#FACC15" stroke-width="1.8"/>
                                        <line x1="100" y1="16" x2="122" y2="50" stroke="#FACC15" stroke-width="1.8"/>
                                        <line x1="50" y1="84" x2="72" y2="50" stroke="#34D399" stroke-width="1.8"/>
                                        <line x1="100" y1="84" x2="122" y2="50" stroke="#34D399" stroke-width="1.8"/>
                                        <text x="48" y="13" fill="#FEF08A" font-size="8.5" font-weight="900" text-anchor="middle">価格</text>
                                        <text x="102" y="13" fill="#FEF08A" font-size="8.5" font-weight="900" text-anchor="middle">味・品質</text>
                                        <text x="48" y="95" fill="#A7F3D0" font-size="8.5" font-weight="900" text-anchor="middle">立地</text>
                                        <text x="102" y="95" fill="#A7F3D0" font-size="8.5" font-weight="900" text-anchor="middle">宣伝不足</text>
                                    </svg>
                                </div>
                            </div>
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">表1：［イ］（内部vs外部環境）</div>
                                <table class="ls-table">
                                    <thead><tr><th>区分</th><th>プラス要因</th><th>マイナス要因</th></tr></thead>
                                    <tbody>
                                        <tr><td><b>内部環境</b></td><td>強み (S)</td><td>弱み (W)</td></tr>
                                        <tr><td><b>外部環境</b></td><td class="hl-blank">［ウ］ (O)</td><td>脅威 (T)</td></tr>
                                    </tbody>
                                </table>
                                <div class="ls-mini-note">例：「駅前イベント開催」は外部のプラス要因！</div>
                            </div>
                        </div>
                    </div>

                    <p class="ls-passage-text">
                        <strong>表1</strong>において、「駅前で大イベントが開催され来客増が見込まれる」といった外部のプラス要因は <span class="ls-blank-chip" id="ls-chip-2">ウ</span> に分類される。さらに、3つの新商品案を客観的に比較するため <strong>表2</strong> の評価表（決定マトリクス）を作成した。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">📊 表2：重み付き意思決定マトリクス（各評価 1〜5点 × 重み）</div>
                        <table class="ls-table">
                            <thead><tr><th>新商品案</th><th>話題性（重み×3）</th><th>手軽さ（重み×2）</th><th>低コスト（重み×1）</th><th>重み付き合計点</th></tr></thead>
                            <tbody>
                                <tr><td>案A：激辛タコ焼き</td><td>5点 (15)</td><td>2点 (4)</td><td>3点 (3)</td><td>22 点</td></tr>
                                <tr><td>案B：ちくわ合体焼</td><td>4点 (12)</td><td>4点 (8)</td><td>4点 (4)</td><td class="hl-blank">［エ］ 点</td></tr>
                                <tr><td>案C：普通のタコ焼</td><td>2点 (6)</td><td>5点 (10)</td><td>5点 (5)</td><td>21 点</td></tr>
                            </tbody>
                        </table>
                    </div>

                    <p class="ls-passage-text">
                        <strong>表2</strong>の「案B：ちくわ合体焼」の重み付き合計点は <span class="ls-blank-chip" id="ls-chip-3">エ</span> 点となり、最も評価が高い <span class="ls-blank-chip" id="ls-chip-4">オ</span> が採用案となる。このように複数の評価基準と重みを設定して比較するメリットは <span class="ls-blank-chip" id="ls-chip-5">カ</span> 点にある。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：結果と要因を魚の骨状に整理する図（図1）', opts: ['特性要因図', '散布図グラフ', '箱ひげ図表', 'ヒストグラム'], ans: 0, hint: '英語では Fishbone Diagram（フィッシュボーン図）とも呼ばれる原因分析図！', exp: '結果（特性）と原因（要因）を体系的に整理する図を<strong>特性要因図</strong>といいます。' },
                    { label: 'イ', title: '空欄［イ］：強み・弱み・機会・脅威の4枠で整理する分析（表1）', opts: ['SWOT分析', 'ABC分析', '相関分析', '回帰分析'], ans: 0, hint: 'Strength・Weakness・Opportunity・Threat の頭文字4文字！', exp: '内部環境（S/W）と外部環境（O/T）で整理する手法を<strong>SWOT分析</strong>といいます。' },
                    { label: 'ウ', title: '空欄［ウ］：表1の外部環境におけるプラス要因（O）', opts: ['機会', '脅威', '強み', '弱み'], ans: 0, hint: 'Opportunity（チャンス）の日本語訳！外部の追い風になる要因！', exp: '外部環境のプラス要因（O）は<strong>機会（Opportunity）</strong>です。' },
                    { label: 'エ', title: '空欄［エ］：表2「案B：ちくわ合体焼」の重み付き合計点', opts: ['24', '20', '18', '12'], ans: 0, hint: '<code>4×3 + 4×2 + 4×1 = 12 + 8 + 4</code> を足し算しよう！', exp: '12 + 8 + 4 = <strong>24点</strong>（案Aの22点、案Cの21点を上回る！）。' },
                    { label: 'オ', title: '空欄［オ］：表2の重み付き合計点が最高となる採用案', opts: ['案B（24点）', '案A（22点）', '案C（21点）', 'すべて同点'], ans: 0, hint: '案A=22点、案B=24点、案C=21点の中で最高得点は？', exp: '合計24点の<strong>案B</strong>が最優先の採用案になります。' },
                    { label: 'カ', title: '空欄［カ］：重み付き決定マトリクスを使う最大のメリット', opts: ['根拠を数値化し合意形成しやすい', '調査データを一切集めずに済む', '必ずコスト最安の案だけが選ばれる', '実行後の評価や改善が不要になる'], ans: 0, hint: '「なんとなく」ではなく重視する観点に重みをつけて点数化する理由は？', exp: '重視する基準を明示し数値で比較できるため、<strong>客観的な根拠で合意形成しやすい</strong>のが強みです。' }
                ]
            }
        ],
        redPenCases: [
            {
                id: 'pdca-rp1', tab: '答案1：ブレストの罠', student: '🐙 たこ焼き探偵（寝不足）の答案',
                intro: 'ブレーンストーミングの運用ルールについて致命的なミスがあるダコ！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: 'ブレーンストーミングは複数人で多くのアイデアを出す発散技法ダコ。', isWrong: false },
                    { text: '現実味のない奇抜な案が出たら時間の無駄なのでその場で批判して却下するダコ！', isWrong: true },
                    { text: '他の人のアイデアを組み合わせる結合改善を積極的に行うダコ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ ブレスト4原則でビシッと論破せよ！',
                tsukkomiOpts: ['批判厳禁！奇抜な案も自由奔放に歓迎だよ！', 'そもそも発言は1人1回までに制限するよ！', 'アイデアは必ず1人で静かに考えるんだよ！'],
                tsukkomiAns: 0,
                diag: { id: 'bs_rule', name: 'ブレスト批判うっかり症候群', tip: '批判厳禁・自由奔放・質より量・結合改善の4原則をセットで暗記！' },
                exp: 'ブレスト最大の鉄則は<strong>批判厳禁</strong>！奇抜な意見こそ結合改善のタネになります。'
            },
            {
                id: 'pdca-rp2', tab: '答案2：PDCAの一方通行', student: '🍢 ちくわ助手（のんびり）の答案',
                intro: 'PDCAサイクルとフィードバックの説明に誤りがあるダコ！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: 'PDCAは Plan(計画)→Do(実行)→Check(評価)→Act(改善) の4段階ダコ。', isWrong: false },
                    { text: 'Actまで終わったら完了なので、評価結果を前に戻すフィードバックは禁止ダコ！', isWrong: true },
                    { text: '問題とは理想と現実のギャップのことダコ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 正しくツッコミを入れよう！',
                tsukkomiOpts: ['評価を前段階に戻して回し続けるのがPDCAだよ！', 'Planの前にCheckを行うのが本来の順番だよ！', 'Doが終わったら評価せず即終了するのが正解だよ！'],
                tsukkomiAns: 0,
                diag: { id: 'pdca_core', name: 'PDCA一方通行勘違い症候群', tip: 'PDCAは「サイクル（循環）」！Check→Actの結果を次のPlanへフィードバックする！' },
                exp: '評価結果を前段階へ戻す<strong>フィードバック</strong>によって継続的に改善するのがPDCAの本質です。'
            },
            {
                id: 'pdca-rp3', tab: '答案3：SWOTの内外混同', student: '🐙 たこ焼き探偵（空腹）の答案',
                intro: 'SWOT分析の分類で内部環境と外部環境を取り違えているダコ！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: 'SWOT分析では自社の特徴と周囲の状況を4つに分けて分析するダコ。', isWrong: false },
                    { text: '「近くに強力なライバル店が開店した」は自社の内部環境である「弱み(W)」に入るダコ！', isWrong: true },
                    { text: '「自社のたこ焼きが安くて美味しい」は内部環境の「強み(S)」に入るダコ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 正しいSWOT分類を教えてやれ！',
                tsukkomiOpts: ['ライバル店開店は外部環境の「脅威(T)」だよ！', 'ライバル店開店は外部環境の「機会(O)」だよ！', 'ライバル店開店は内部環境の「強み(S)」だよ！'],
                tsukkomiAns: 0,
                diag: { id: 'pdca_core', name: 'SWOT内外あべこべ症候群', tip: '自分たちでコントロールできない周囲の変化＝外部環境（プラスは機会O・マイナスは脅威T）！' },
                exp: '競合店の出現は自社外からのマイナス要因なので<strong>外部環境の「脅威（T）」</strong>に分類されます。'
            }
        ],
        generateSpeedQ: () => {
            const pool = [
                { tag: 'PDCA', text: 'PDCAサイクルの「C（Check）」が意味する段階は？', o: ['評価・検証', '計画・立案', '実行・運用', '改善・修正'], a: 0 },
                { tag: 'ブレスト', text: 'ブレーンストーミングの4原則に含まれないものは？', o: ['批判厳禁', '質より量', '結合改善', '少数精鋭で即却下'], a: 3 },
                { tag: '収束技法', text: '付箋の多数の意見をグルーピングして統合する収束技法は？', o: ['KJ法', '二分探索法', 'パリティ法', 'シフト法'], a: 0 },
                { tag: '要因分析', text: '結果と原因を「魚の骨」のように整理して真因を探る図は？', o: ['特性要因図', '箱ひげ図', '散布図', '帯グラフ'], a: 0 },
                { tag: 'SWOT', text: 'SWOT分析で「外部環境のプラス要因（O）」を表す日本語は？', o: ['機会', '脅威', '強み', '弱み'], a: 0 },
                { tag: 'PPDAC', text: 'PPDACサイクルの「D」が表す段階は？', o: ['Data（データ収集）', 'Design（装飾）', 'Delete（削除）', 'Debug（修正）'], a: 0 }
            ];
            const p = pool[Math.floor(Math.random() * pool.length)];
            const ansTxt = p.o[p.a];
            const sh = [...p.o].sort(() => Math.random() - 0.5);
            return { tag: p.tag, text: p.text, opts: sh, ans: sh.indexOf(ansTxt) };
        },
        projectorQuestions: [
            { badge: 'LIVE Q1 // 問題解決', q: '問題解決における「問題」の正しい定義は？', choices: ['① 理想と現実のギャップ', '② 計算が難しい数式のこと', '③ コンピュータの故障のみ', '④ 誰にも解けない謎のこと'], ans: 0, exp: 'あるべき姿（理想）と現状（現実）の差を「問題」と定義します！' },
            { badge: 'LIVE Q2 // ブレスト', q: 'ブレーンストーミングで絶対に守るべき最重要ルールは？', choices: ['① 批判厳禁', '② 質より速さ', '③ 多数決即決', '④ 1人で黙考'], ans: 0, exp: '批判厳禁・自由奔放・質より量・結合改善の4原則！' },
            { badge: 'LIVE Q3 // PPDAC', q: 'データ活用型サイクル「PPDAC」の3番目のステップ「D」は？', choices: ['① Do（実行）', '② Data（データ収集）', '③ Design（設計）', '④ Delete（削除）'], ans: 1, exp: 'Problem → Plan → Data → Analysis → Conclusion の順！' },
            { badge: 'LIVE Q4 // 収束技法', q: 'ブレストで出た付箋を仲間分け・図解してまとめる技法は？', choices: ['① KJ法', '② SWOT分析', '③ 特性要因図', '④ モンテカルロ法'], ans: 0, exp: '発散（ブレスト）→ 収束（KJ法）の王道コンビ！' },
            { badge: 'LIVE Q5 // SWOT', q: 'SWOT分析で「近くの駅が新設され来客増のチャンス」はどれ？', choices: ['① 強み(S)', '② 弱み(W)', '③ 機会(O)', '④ 脅威(T)'], ans: 2, exp: '自社外のプラス要因なので「機会（Opportunity）」です！' }
        ]
    });

    window.appExamSuite = suite;
    window.addEventListener('DOMContentLoaded', () => {
        document.getElementById('btn-suite-mock')?.addEventListener('click', () => suite.openMock());
        document.getElementById('btn-suite-hub')?.addEventListener('click', () => suite.openHub());
    });
})();
