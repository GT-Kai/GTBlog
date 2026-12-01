---
title: '碎裂图怎么建：从 MetFrag 到 ICEBERG'
description: 'CFM-ID 只是其中一条路线。本文把碎裂图/树的构建方法分成组合枚举、规则与概率、组合优化、神经网络生成和神经-符号推理五类，比较它们如何枚举碎片、如何剪枝、如何打分，以及各自适合什么问题。'
pubDate: 2026-12-01
category: '科研'
tags: ['质谱', '代谢组学', '碎裂图', '算法', '综述']
---

在非靶向代谢组学里，一张 MS² 谱通常只有几十个峰，却可能对应成千上万个结构。**碎裂图（fragmentation graph）** 是把“这个结构可能怎么碎”显式写下来的中间表示：节点是离子或碎片，边是一次中性丢失或碎裂反应。

[上一篇综述](/writing/metabolomics-ms-identification-progress)里，CFM-ID 被放在“参考端”和“推断端”之间：它既枚举碎裂路径，又给路径分配概率，最后预测一张谱。但构建碎裂图远不止这一种做法。过去二十年，这个方向至少演化出五条路线：组合断键、规则与概率模型、组合优化、神经网络生成，以及最近的神经-符号推理。

本文先区分“图”和“树”，再按这五条路线梳理代表方法，最后给出按任务选择的建议。它不试图覆盖所有软件，重点在于回答一个问题：**当一张谱被写成一张图时，这张图到底是怎么来的？**

## 1 先分清图、树和 DAG

在文献里，fragmentation graph、fragmentation tree、fragmentation DAG 经常混用，但它们描述的不是同一件事。

- **碎裂图**：把候选结构所有可能的碎裂方式放在一起。节点是碎片离子，边是断裂反应或中性丢失；同一个碎片可以由多条路径到达，所以它通常是有向无环图（DAG）。
- **碎裂树**：从图中选出一棵以母离子为根、每个节点只有一个父节点的树。它要求每个碎片只有一条“最合理”的生成路径，因此可以用组合优化求解。
- **碎裂 DAG**：保留多条路径，允许同一个碎片有多个前体。CFM-ID、ICEBERG 和 AIMe 更接近这种结构。

这个区别不是术语游戏。树的结构限制会直接影响结论。SIRIUS 文档就明确指出[1]，树模型有两个固有现象：**pull-up**（碎片被放得比实际更深，因为算法偏好多个小损失而不是一个大损失）和 **parallelogram**（同一个碎片本可由两条不同路径产生，但树只能保留一条）。前者影响对碎裂深度的解释，后者影响对反应路径的判断。

**图的规模由枚举规则决定，树的形状由打分或优化决定。** 这是理解所有方法的分水岭：有的方法主要解决“怎么把所有可能的碎片列出来”，有的方法主要解决“在列出来的碎片里，哪一棵树最能解释观测谱”。

![碎裂图与碎裂树：图保留所有可行路径，树只保留一组自洽的碎裂级联](/images/fragmentation-graph/graph-vs-tree.svg)

*图 1：碎裂图与碎裂树的关系。节点是碎片/离子，边是中性丢失或碎裂反应；同一碎片可有多条路径到达，树必须为每个节点选择一个父节点。*

## 2 路线一：组合断键与子结构枚举

最直接的做法，是把分子里的键逐个断开，或者把原子/子结构逐个移除，生成所有理论碎片，再与实验峰匹配。MetFrag 和 MAGMa 是这条路线最常被引用的两个代表。

### MetFrag：断键、匹配、排序

MetFrag 的思路很朴素：对每个候选结构，递归断裂单键和特定类型的键，考虑氢重排等规则，生成理论碎片和中性丢失；然后把理论碎片的 m/z 与实验峰在容差内匹配，根据匹配峰的数量、强度和解释比例打分，最后对候选排序[2,3]。

它不预测碎片强度，也不输出一张“预测谱”。实验峰的强度直接进入打分函数，理论碎片只负责解释“这个峰可能来自哪一段结构”。因此 MetFrag 更像一个**假设检验器**：给定结构和实测谱，问“这个结构能不能解释这些峰”。

优点是透明、无需训练数据、对候选库外的结构也能工作；缺点是组合爆炸，碎裂规则对重排、环化和多步级联的覆盖有限，而且打分对参数和参考谱质量敏感。

### MAGMa：以子结构为单位注释 MSn

MAGMa 走得更远一点。它不是只断单键，而是以原子/子结构为单位生成候选碎片，并把它们映射到多级 MSn 谱树上，做子结构注释[4]。对于有 MS³ 甚至 MS⁴ 数据的化合物，MAGMa 能沿着谱树逐级解释碎片之间的关系，而不仅是把一张 MS² 当成孤立峰列表。

MAGMa 的“移除原子/子结构”思路也影响了后来的神经网络方法。ICEBERG 的训练数据，就是用 MAGMa 的变体构建碎裂树得到的[5]。这说明组合枚举不只是老派工具，它还是很多学习方法的“标签工厂”。

## 3 路线二：规则、概率与混合模型

组合断键把所有键都当成候选，规则方法则试图把化学知识写进枚举过程：哪些键容易断、哪些官能团会发生氢重排、哪些环会开、哪些中性丢失常见。

### CFM-ID：竞争碎裂模型

CFM-ID 是这条路线里最系统的一个。它先通过断键、氢重排、开环等反应枚举碎片，构建碎裂图；然后假设同一个节点上的多条碎裂反应互相竞争，用转移概率描述每条反应的相对速率。一个碎片的总概率，等于所有到达它的路径概率之和，再映射为预测谱中的相对强度[6]。

这些转移概率不是手工设定的，而是从实验谱库中学习得到。后续版本扩展了负离子模式、脂质规则和开环建模，并改进了强度预测[7]。因此 CFM-ID 同时具备两重身份：它既是一个碎裂图构建器，也是一个正向谱预测器。

### MS-FINDER 与 Mass Frontier：把规则写成库

MS-FINDER 是另一类代表。它把九条氢重排规则和大量碎裂规则写进打分，对候选结构做 in silico 碎裂，再与实验谱匹配[8]。Mass Frontier 则更偏商业软件，规则来自文献中的反应机理，覆盖范围广，但可解释性和可复现性取决于版本与规则库。

规则方法的优点是化学可解释性强、对训练数据依赖小；缺点是规则偏向“已经被写下来的化学”。遇到罕见骨架、重排或环化反应，规则可能完全漏掉。CFM-ID 用学习到的概率缓解了这个问题，但它的枚举空间仍然受规则限制。

## 4 路线三：组合优化与贝叶斯树重建

前两条路线都从“结构”出发。SIRIUS 走的是另一条路：**先不管结构，直接从谱图反推一棵碎裂树。**

### SIRIUS：在候选分子式下找最优树

SIRIUS 的流程可以拆成三步。第一，对母离子质量在容差内的每个候选分子式，枚举所有可能的碎片分子式；第二，把每个峰的可能解释作为节点，构建一张“着色图”（同一峰的不同解释共享颜色）；第三，给边赋权，寻找一棵最大权重的“彩色子树”，作为该分子式下最合理的碎裂树[9,10]。

这棵树有两个作用：它决定哪些峰是信号、哪些是噪声，也决定每个碎片对应哪个分子式、每次丢失对应什么中性分子。树的得分就是该候选分子式的得分。寻找最大彩色子树是 NP 难问题，但可以用整数线性规划或动态规划在可接受时间内求解；SIRIUS 4 又通过算法工程把速度提升了约 36 倍[11]。

### ZODIAC 与 Passatutto：把树用于公式和 FDR

ZODIAC 在 SIRIUS 的树评分之上加入 Gibbs 采样，做不依赖结构库的分子式注释[12]。Passatutto 则反过来利用碎裂树生成 decoy 谱：把真实谱的碎裂树扰动成“化学上像、但不可能来自真实代谢物”的谱，用它们估计谱库匹配的 FDR[13]。

这条路线最大的优势是**不需要结构库**：它只要求高分辨质谱和碎裂模式，就能给出分子式和碎裂解释。局限也很明显：树只解释分子式层面的碎裂，不直接给结构；树的形状受打分函数影响，pull-up 和 parallelogram 会改变对路径的解释；对于结构异构体，树本身并不区分。

## 5 路线四：神经网络生成碎裂图

组合枚举和规则系统都需要显式写出碎裂过程。神经网络方法则试图从数据里学习[14]“哪些键会断、断到什么程度、碎片有多强”。

### ICEBERG：自回归生成简化 DAG

ICEBERG 把碎裂图生成拆成两个模块：第一个模块自回归地预测一个简化的碎裂 DAG，第二个模块给生成的碎片分配强度[5]。它的枚举单位不是“断键”，而是“移除原子/子结构”，这一点继承自 MAGMa；训练标签也来自 MAGMa 构建的碎裂树。

这样做的好处是速度快：模型不需要穷举所有键的组合，而是学会只生成最可能的那一小部分碎片。论文报告它在谱预测和候选检索上都优于此前的组合方法，尤其在天然产物骨架上表现更好。代价是它学的是 MAGMa 的碎裂偏好，MAGMa 规则覆盖不到的反应，ICEBERG 也很难凭空学会。

### FraGNNet：递归断键 + 图神经网络

FraGNNet 保留了递归断键的枚举框架，但用图神经网络学习碎片分布，并以高质量精度为目标[15]。它把碎裂 DAG 截断到深度 3 或 4，在可计算的范围内学习“哪些碎片值得保留”，再预测这些碎片的强度。相比纯黑箱的分箱谱预测，它的中间变量仍然对应具体的碎片和分子式，因此更容易解释。

### GrAFF-MS 与 RASSP：不显式建图的近亲

GrAFF-MS 不生成碎裂图，而是预定义一个常见分子式/中性丢失的词汇表，用图神经网络预测每个分子式的强度[16]；RASSP 则枚举子式/原子子集，再预测其概率分布[17]。它们和碎裂图方法的目标相同——从结构预测谱——但中间表示不是图，而是“公式集合”或“子集”。在比较时要把它们和 ICEBERG、FraGNNet 区分开：**不是所有 neural spectrum prediction 都在建碎裂图。**

神经网络路线的共同问题是训练数据偏差。模型往往在 NIST、GNPS 或 MAGMa 生成的树上训练，学到的是这些数据源的碎裂偏好；遇到训练集外的骨架、电荷状态或碰撞能，泛化能力会下降。另一个问题是有效性：生成的碎片是否化学可行，需要额外的价态、质量和连通性检查。

## 6 路线五：神经-符号反应算子

最新的一类方法，试图把“符号规则的可解释性”和“神经网络的搜索能力”结合起来。AIMe 的 DeepMS²Reasoner 是一个代表[18]。

它没有把碎裂当成“断键 → 碎片”的一步映射，而是定义了一组化学动作：线性键断裂、环键断裂、切除（excision）。每个动作都要通过连通性、氢平衡、价态等硬约束；等价的片段用规范图哈希合并。神经侧（ALEA）读取当前片段和实验条件，给所有候选动作加“停止”打分，只展开概率不可忽略的分支。最终得到的是一张带分子式、质量和推定结构的碎裂 DAG，碎片强度由“停止概率 × 累计到达概率”传播得到。

这条路线的新意在于：**它不是枚举所有键的组合，而是在一个由化学动作定义的状态空间里做有引导的搜索。** 切除算子可以表达前体中根本不存在的“产物离子键”，这是只靠断键的模型系统性够不到的。代价是 Markov 假设（只看当前片段，不看完整历史）、剪枝会漏掉低概率但真实的路径，以及算子集合仍然有限。

## 7 旁支：物理模拟

还有一类方法不构建离散碎裂图，而是直接模拟碎裂的物理过程。QCEIMS 用量子化学和分子动力学模拟电子电离后的解离，再统计碎片分布[19]；详细拆解见[《QCEIMS：用量子化学和分子动力学“跑”一遍电子电离》](/writing/qceims-electron-ionization-md)。它不依赖碎裂规则库，理论上可以处理新型骨架，但计算成本高，通常用于小规模验证或方法学比较，而不是高通量注释。

对脂质等特定类别，也有基于动力学 Monte Carlo 的专用模拟器。它们和碎裂图方法的关系是互补的：图方法负责“可解释的候选空间”，物理模拟负责“给某个机制提供独立支持”。

## 8 怎么选：按任务而不是按名气

把五条路线放在一张图上，可以看到它们的分工（图 2）。没有一种方法在所有任务上都最好，选择取决于你手里有什么、想得到什么。

![碎裂图构建方法的五条路线：横轴是枚举方式，纵轴是主要目标；位置为示意，不代表性能排名](/images/fragmentation-graph/method-map.svg)

*图 2：碎裂图构建方法的路线地图。位置表示主要倾向，同一方法可能跨路线。*

- **只有高分辨 MS²，没有候选结构**：优先 SIRIUS/ZODIAC，用碎裂树做分子式和初步碎裂解释。
- **有候选结构库，想做候选排序**：MetFrag 或 MAGMa，重点看碎片解释和候选打分。
- **需要预测谱、扩展参考库**：CFM-ID、ICEBERG、FraGNNet；如果关注新骨架，可以试 AIMe 这类神经-符号方法。
- **需要子结构/指纹**：SIRIUS + CSI:FingerID[20]、MAGMa 的 MSn 子结构注释。
- **需要 decoy 或 FDR**：Passatutto 这类基于碎裂树的 decoy 生成方法。
- **天然产物、全新骨架**：神经/神经-符号方法更有吸引力，但必须用标准品或合成验证；不要直接把生成图当成结构证据。

实际项目中，比较稳妥的做法是**跑两条独立路线**：一条基于候选结构（MetFrag/MAGMa），一条基于谱图反推（SIRIUS/ZODIAC），必要时再加一条正向谱预测（CFM-ID/ICEBERG）作为交叉检查。比较它们对同一批峰的解释是否一致。如果两条路线给出不同的碎裂树，分歧本身就是有价值的线索：它说明某个峰的归属、某个中性丢失或某个分子式假设还不稳。

## 9 还没解决的问题

碎裂图方法看起来已经很成熟，但几个基础问题仍然没有统一答案。

**第一，枚举空间与剪枝。** 断键数一多，组合空间就爆炸；剪得太狠，又会漏掉真实路径。CFM-ID 用概率剪枝，ICEBERG 用学习到的生成器剪枝，AIMe 用动作概率剪枝——本质上都是在“覆盖率”和“可计算性”之间做取舍。

**第二，重排、开环与电荷。** 很多真实碎裂涉及氢迁移、环打开、电荷重排，简单的断键模型表达不了。规则方法靠人写，学习方法靠数据，两者都可能漏掉罕见机制。

**第三，树与图的取舍。** 树让优化可行，但会引入 pull-up 和 parallelogram；图更真实，但计算和解释都更难。未来可能会出现更多“图生成 + 树解释”的混合结构。

**第四，强度预测与校准。** CFM-ID 和神经网络能预测强度，但强度预测的误差仍然很大；MetFrag 这类方法干脆不预测强度。把“预测谱”当成“实验谱”使用，是当前一个很危险的误区。

**第五，评测。** 大多数论文只报告 top-1/top-10 或谱相似度，很少评估碎裂图本身是否正确：节点公式对不对、边上的中性丢失对不对、路径是否化学可行。缺少图级别的基准，很难判断一个方法是真的更懂碎裂，还是只是更会拟合排行榜。

最后需要记住：**碎裂图是模型对“峰从哪来”的一种假设，不是实验证据本身。** 它能帮你把候选空间摊开、把矛盾暴露出来，但不能替代标准品、合成或正交测量。这和[上一篇综述](/writing/metabolomics-ms-identification-progress)的结论一致：图越漂亮，越要问它的每一条边凭什么存在。

## 参考文献

<div class="reference-list">
<p>[1] Bright Giant GmbH. SIRIUS 6 documentation. https://v6.docs.sirius-ms.io/ (accessed 2026-12-01).</p>
<p>[2] Wolf S, Schmidt S, Müller-Hannemann M, et al. In silico fragmentation for computer assisted identification of metabolite mass spectra. BMC Bioinformatics, 2010, 11: 148. DOI: <a href="https://doi.org/10.1186/1471-2105-11-148">10.1186/1471-2105-11-148</a>.</p>
<p>[3] Ruttkies C, Schymanski E L, Wolf S, et al. MetFrag relaunched: incorporating strategies beyond in silico fragmentation. Journal of Cheminformatics, 2016, 8: 32. DOI: <a href="https://doi.org/10.1186/s13321-016-0115-9">10.1186/s13321-016-0115-9</a>.</p>
<p>[4] Ridder L, van der Hooft J J J, Verhoeven S, et al. Substructure-based annotation of high-resolution multistage MSn spectral trees. Rapid Communications in Mass Spectrometry, 2012, 26: 2461–2471. DOI: <a href="https://doi.org/10.1002/rcm.6364">10.1002/rcm.6364</a>.</p>
<p>[5] Goldman S, Li J, Coley C W. Generating molecular fragmentation graphs with autoregressive neural networks. Analytical Chemistry, 2024, 96: 3419–3428. DOI: <a href="https://doi.org/10.1021/acs.analchem.3c04654">10.1021/acs.analchem.3c04654</a>.</p>
<p>[6] Allen F, Greiner R, Wishart D. Competitive fragmentation modeling of ESI-MS/MS spectra for putative metabolite identification. Metabolomics, 2015, 11: 98–110. DOI: <a href="https://doi.org/10.1007/s11306-014-0676-4">10.1007/s11306-014-0676-4</a>.</p>
<p>[7] Wang F, Liigand J, Tian S, et al. CFM-ID 4.0: more accurate ESI-MS/MS spectral prediction and compound identification. Analytical Chemistry, 2021, 93: 11692–11700. DOI: <a href="https://doi.org/10.1021/acs.analchem.1c01465">10.1021/acs.analchem.1c01465</a>.</p>
<p>[8] Lai Z, Tsugawa H, Wohlgemuth G, et al. Identifying metabolites by integrating metabolome databases with mass spectrometry cheminformatics. Nature Methods, 2018, 15: 53–56. DOI: <a href="https://doi.org/10.1038/nmeth.4512">10.1038/nmeth.4512</a>.</p>
<p>[9] Böcker S, Rasche F. Towards de novo identification of metabolites by analyzing tandem mass spectra. Bioinformatics, 2008, 24(16): i49–i55. DOI: <a href="https://doi.org/10.1093/bioinformatics/btn270">10.1093/bioinformatics/btn270</a>.</p>
<p>[10] Böcker S, Dührkop K. Fragmentation trees reloaded. Journal of Cheminformatics, 2016, 8: 5. DOI: <a href="https://doi.org/10.1186/s13321-016-0116-8">10.1186/s13321-016-0116-8</a>.</p>
<p>[11] Dührkop K, Fleischauer M, Ludwig M, et al. SIRIUS 4: a rapid tool for turning tandem mass spectra into metabolite structure information. Nature Methods, 2019, 16: 299–302. DOI: <a href="https://doi.org/10.1038/s41592-019-0344-8">10.1038/s41592-019-0344-8</a>.</p>
<p>[12] Ludwig M, Nothias L F, Dührkop K, et al. Database-independent molecular formula annotation using Gibbs sampling through ZODIAC. Nature Machine Intelligence, 2020, 2: 629–641. DOI: <a href="https://doi.org/10.1038/s42256-020-00234-6">10.1038/s42256-020-00234-6</a>.</p>
<p>[13] Scheubert K, Hufsky F, Petras D, et al. Significance estimation for large scale metabolomics annotations by spectral matching. Nature Communications, 2017, 8: 1494. DOI: <a href="https://doi.org/10.1038/s41467-017-01318-5">10.1038/s41467-017-01318-5</a>.</p>
<p>[14] Hong Y, Ye Y, Tang H. Machine learning in small-molecule mass spectrometry. Annual Review of Analytical Chemistry, 2025, 18: 193–215. DOI: <a href="https://doi.org/10.1146/annurev-anchem-071224-082157">10.1146/annurev-anchem-071224-082157</a>.</p>
<p>[15] Young A, Wang F, Wishart D, et al. FraGNNet: a deep probabilistic model for tandem mass spectrum prediction. arXiv:2404.02360, 2024.</p>
<p>[16] Murphy M, Jegelka S, Fraenkel E, et al. Efficiently predicting high resolution mass spectra with graph neural networks. Proceedings of the 40th International Conference on Machine Learning, 2023, PMLR 202.</p>
<p>[17] Zhu R L, Jonas E. Rapid approximate subset-based spectra prediction for electron ionization–mass spectrometry. Analytical Chemistry, 2023, 95: 2653–2663. DOI: <a href="https://doi.org/10.1021/acs.analchem.2c02093">10.1021/acs.analchem.2c02093</a>.</p>
<p>[18] Acikalin U U, Feng D, Ferber A M, et al. Charting the small-molecule universe from mass spectra with neuro-symbolic AI. bioRxiv, 2026. DOI: <a href="https://doi.org/10.64898/2026.08.05.743095">10.64898/2026.08.05.743095</a>.</p>
<p>[19] Bauer C A, Grimme S. How to compute electron ionization mass spectra from first principles. Journal of Physical Chemistry A, 2016, 120: 3755–3766. DOI: <a href="https://doi.org/10.1021/acs.jpca.6b02907">10.1021/acs.jpca.6b02907</a>.</p>
<p>[20] Dührkop K, Shen H, Meusel M, et al. Searching molecular structure databases with tandem mass spectra using CSI:FingerID. PNAS, 2015, 112: 12580–12585. DOI: <a href="https://doi.org/10.1073/pnas.1509788112">10.1073/pnas.1509788112</a>.</p>
</div>
