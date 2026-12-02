---
title: '从结构到谱图：七条路线，以及它们为什么必须互补'
description: '结构到谱图的正向预测已经从“能画一张谱”走到“能给候选重排”。本文比较规则枚举、概率碎裂、组合优化、神经图生成、端到端预测、神经-符号与物理模拟七条路线，梳理各自产出、误差来源与当前边界，并给出可操作的互补流程。'
pubDate: 2026-12-02T09:00:00
category: '科研'
tags: ['质谱', '代谢组学', '谱图预测', '方法综述', '深度学习']
---

在非靶向代谢组学里，“结构 → 谱图”曾经只是一个辅助步骤：查到候选之后，画一张理论谱，看看能不能解释几个峰。现在它变成了基础设施。AIMe 给 PubChem 上亿个结构预测了 8 亿多张 MS² 谱，CFM-ID 和 ICEBERG 被用来重排候选，SIRIUS 的碎裂树则反过来约束结构搜索。

但“能画谱”和“能当证据”是两件事。一个预测谱可以很漂亮，却仍然分不清同分异构体；一个模型可以在 NIST20 上拿到 0.83 的余弦，到了 MassSpecGym 就掉到 0.59。

站内已经拆过其中几条：[碎裂图怎么建](/writing/fragmentation-graph-methods)、[QCEIMS 怎么跑](/writing/qceims-electron-ionization-md)、[AIMe 怎么用神经-符号做推理](/writing/aime-neuro-symbolic-ms2)。这篇不再重复细节，而是把它们放在同一张桌上，回答三个问题：现在走到哪一步？各类方法各自擅长什么、错在哪里？它们能不能互补、怎么互补？

## 1 先把三个任务分开

在讨论之前，需要先把三件事分开，否则很容易把不同来源的数字放在一起比较。

- **正向预测（forward）**：输入结构，输出谱图，即一组 m/z 与强度。CFM-ID、ICEBERG、NEIMS、AIMe 都属于这一类。
- **反向推断（inverse）**：输入谱图，输出分子式、分子指纹、候选结构或生成结构。SIRIUS/CSI:FingerID、MSNovelist、MIST、DiffMS 走的是这条路。
- **候选重排（reranking）**：反向先给出候选，正向再预测每个候选的谱，按相似度排序。它不是独立任务，而是前两者的接口。

正向预测最常见的落地方式其实是第三件事。单独拿正向预测器做鉴定，等于让模型在开放化学空间里自由生成，误差不可控；把它放在反向候选之后做重排，搜索空间被分子式和候选库压缩，预测误差才变得可管理。

评测也要分三层：**谱相似度**（cosine）、**碎片/图正确性**（节点公式、边上的中性丢失、路径是否化学可行）、**鉴定置信度**（top-k、校准、FDR）。大多数论文只报第一层，所以“0.83 的余弦”经常被误读成“83% 的鉴定准确率”。

## 2 七条路线

图 1 把七条路线的中间表示和主要误差放在一起。它们不是七个竞品，而是七种不同的“把结构翻译成峰”的方式；其中组合优化严格说是反向推断，物理模拟则绕开了离散图，但它们都是正向预测的重要参照系。

![七条结构→谱图预测路线：规则枚举、概率碎裂、组合优化、神经图生成、端到端预测、神经-符号与物理模拟，各自的中间表示和主要误差来源](/images/structure-to-spectrum/method-cards.svg)

*图 1：七条路线的中间表示与误差来源。位置不代表性能排名；同一方法可能跨路线。*

### 2.1 规则与组合枚举：把化学写下来

最直接的做法是把键逐个断开，生成理论碎片，再和实验峰匹配。MetFrag 是这条路线最常被引用的代表：递归断裂单键和特定类型的键，考虑氢重排，生成碎片与中性丢失，然后按匹配峰数、强度和解释比例给候选排序[1,2]。

MetFrag 不预测强度，也不输出一张完整的预测谱。它的角色更像**假设检验器**：给定结构和实验谱，问“这个结构能不能解释这些峰”。MAGMa 把枚举单位从键扩展到原子/子结构，并沿着 MSn 谱树做子结构注释[3]；MS-FINDER 则把氢重排和碎裂规则写进打分[4]。

优点是透明、无需训练数据、对库外结构也能工作。缺点是组合爆炸，规则对重排、环化和多步级联覆盖有限，而且打分对参数和参考谱质量敏感。

### 2.2 概率碎裂：给竞争反应分配概率

CFM-ID 在同样的枚举框架上多做了一步：它假设同一节点上的多条碎裂反应互相竞争，用转移概率描述相对速率；一个碎片的总概率等于所有到达它的路径概率之和，再映射为相对强度[5]。这些转移概率不是手工设定的，而是从实验谱库中学习得到。

因此 CFM-ID 同时是碎裂图构建器和正向谱预测器。4.0 版本扩展了负离子模式、脂质规则和开环建模[6]。它的优势是输出带强度的谱，能直接用于候选重排；局限是枚举空间仍然受规则限制，遇到规则没写下来的重排，概率模型也学不到。

### 2.3 组合优化：从谱反推一棵树

前两条路线都从结构出发。SIRIUS 走的是反方向：先不管结构，直接从谱图反推一棵碎裂树。

它对每个候选分子式枚举可能的碎片分子式，把每个峰的解释作为节点构建着色图，再寻找最大权重的彩色子树[7,8,9]。这棵树决定哪些峰是信号、每个碎片对应什么分子式、每次丢失是什么中性分子。ZODIAC 在树评分上加入 Gibbs 采样，做不依赖结构库的分子式注释[10]；Passatutto 则把真实谱的树扰动成 decoy，用它们估计谱库匹配的 FDR[11]。

这条路线的价值是**不需要结构库**，但它不直接给结构，只给分子式和碎裂解释；树还有 pull-up 和 parallelogram 两个固有伪影，会影响对碎裂深度和路径的判断。关于图与树的区别，[上一篇](/writing/fragmentation-graph-methods)有更细的拆解。

### 2.4 神经图生成：学会只长哪些枝

神经网络方法试图从数据里学习“哪些键会断、断到什么程度、碎片有多强”，而不是把所有组合都枚举出来。

ICEBERG 把碎裂图生成拆成两步：自回归地预测一个简化的碎裂 DAG，再给碎片分配强度[12]。它的枚举单位是“移除原子/子结构”，训练标签来自 MAGMa 构建的树。FraGNNet 保留递归断键的框架，但用图神经网络学习碎片分布，把 DAG 截断到深度 3 或 4，再预测强度[13]。

好处是快：模型学会只生成最可能的那一小部分碎片。代价是它学的是训练数据源的碎裂偏好；MAGMa 规则覆盖不到的反应，ICEBERG 也很难凭空学会。生成的碎片是否化学可行，还需要额外的价态、质量和连通性检查。

### 2.5 端到端神经预测：直接从结构到谱

还有一类方法不显式建图，直接学习“结构 → 谱”的映射。NEIMS 用分子指纹预测 EI 谱[14]；GrAFF-MS 预定义一个常见分子式/中性丢失的词汇表，用 GNN 预测每个分子式的强度[15]；RASSP 枚举子式/原子子集，再预测其概率分布[16]。

它们和 ICEBERG、FraGNNet 的目标相同，但中间表示不是图，而是“公式集合”或“子集”。比较时要把它们区分开：**不是所有 neural spectrum prediction 都在建碎裂图。**

这类方法在域内通常很快、很准，但黑箱程度高；遇到训练集外的骨架、电荷状态或碰撞能，泛化会下降。EI 和 CID 的物理过程也不同，不能直接互相迁移。

另一条相邻路线不直接预测谱，而是学习谱的低维表示。DreaMS 用自监督学习海量未注释谱，得到可用于相似度、聚类和性质预测的嵌入[17]。它不是正向预测器，但可以作为候选粗筛或分子网络的前置步骤。

### 2.6 神经-符号：在化学动作空间里搜索

最新的一类方法试图把符号规则的可解释性和神经网络的搜索能力结合起来。AIMe 的 DeepMS²Reasoner 是一个代表[18]。

它没有把碎裂当成“断键 → 碎片”的一步映射，而是定义了一组化学动作：线性键断裂、环键断裂、切除。每个动作都要通过连通性、氢平衡、价态等硬约束；等价的片段用规范图哈希合并。神经侧读取当前片段和实验条件，给所有候选动作加“停止”打分，只展开概率不可忽略的分支。最终得到的是一张带分子式、质量和推定结构的碎裂 DAG，碎片强度由“停止概率 × 累计到达概率”传播得到。

这条路线的新意在于：**它不是枚举所有键的组合，而是在一个由化学动作定义的状态空间里做有引导的搜索。** 切除算子可以表达前体中根本不存在的“产物离子键”，这是只靠断键的模型系统性够不到的。

代价是 Markov 假设（只看当前片段，不看完整历史）、剪枝会漏掉低概率但真实的路径，以及算子集合仍然有限。AIMe 预印本报告的域内余弦是 **0.83**，CASMI 2022 降到 **0.67**，MassSpecGym 降到 **0.59**；在同分异构体 decoy 集上 top-1 只有 **35.6%**[18]。这几个数字基本标出了当前的天花板。

### 2.7 物理模拟：让键自己断

还有一类方法不构建离散碎裂图，而是直接模拟碎裂的物理过程。QCEIMS 在 70 eV 电子电离后，用半经验量子化学跑数千条分子动力学轨迹，让键自己断，再按电荷和统计把碎片拼成谱图[19]；QCxMS 把同一套思路扩展到 CID[20]。

它不依赖碎裂规则库，理论上可以处理新型骨架；每一条峰都可以回到一条具体的轨迹，看到哪个键先断、哪个中间体出现、电荷什么时候转移。代价是计算成本高：几百到上千 CPU 小时换一张谱，模拟时间也远短于实验的微秒量级。

所以它通常不用于高通量注释，而是用于小规模验证：新骨架、罕见重排、同位素标记，或者给某个机制提供独立支持。完整拆解见[《QCEIMS：用量子化学和分子动力学“跑”一遍电子电离》](/writing/qceims-electron-ionization-md)。

## 3 当前水平：四个数字，三个瓶颈

把上面的方法放在一起，当前的水平可以用四个数字概括。

| 基准 | 平均余弦 / top-1 | 读法 |
|---|---|---|
| NIST20（与训练同源） | 0.83 | 域内谱形已接近可用 |
| CASMI 2022（盲测） | 0.67 | 跨数据集明显下降 |
| MassSpecGym（盲测） | 0.59 | 复杂分子仍不足 |
| CASMI 异构体 decoy | 35.6% | 知道“大概长什么样”，分不清是哪一个 |

*表 1：AIMe 预印本报告的谱预测与异构体区分结果[18]。不同模型用同一套数据划分。*

这几个数字说明：域内“画得像”已经基本解决；跨数据集、跨条件、跨骨架的“画得准”还没有；同分异构体是另一道坎。

三个瓶颈分别是：

1. **强度校准。** 余弦相似度由高强度峰主导，低强度峰和噪声区的误差被掩盖；而很多结构信息恰恰在低强度峰里。预测谱看起来“整体很像”，不代表关键诊断离子对。
2. **条件依赖。** 加合物、碰撞能、仪器、极性都会改变谱图。一个在 20 eV 训练的模型，拿去比 40 eV 的实验谱，余弦再高也没有意义。目前多数模型的条件输入仍然很粗，甚至没有。
3. **同分异构体与立体化学。** 共享骨架的异构体碎片几乎一样，正向预测很难区分；立体化学目前基本没有显式建模。AIMe 的 35.6% 是一个很诚实的提醒。

此外还有大分子衰减：所有模型（包括 AIMe）的预测精度随分子量增加而下降，1200 Da 以上明显掉队，因为训练数据里大分子的碎裂路径太稀疏。

这也是为什么 AIMe 把自己定位成 **contextualization** 而不是 identification：它输出的是未知物在已知化学空间中的邻域，不是身份。拿预测谱匹配当注释依据，最多只能支撑 MSI Level 3，不是 Level 2。

## 4 为什么可以互补

互补不是把几个模型的余弦平均一下。真正的互补要求**误差来源不同**。

从图 1 可以看到，七条路线的误差不在同一个地方：规则方法错在“覆盖不到”，神经网络错在“分布外”，物理模拟错在“算不起/近似太粗”。这些错误不完全相关，所以交叉检查有信息量。

反过来，如果两个方法共享同一套训练标签（比如都学 MAGMa 的树），它们的错误会高度相关；这种“互补”是假的。判断两个方法能不能互补，先问它们的标签、枚举空间和近似来自哪里，而不是看名字是否一个叫“规则”、一个叫“神经网络”。

具体来说，互补可以发生在三个层面：

- **覆盖 vs 精度。** 规则和 CFM-ID 覆盖已知化学，神经网络覆盖数据里的模式，物理模拟提供不依赖训练数据的独立轴。三者对“没见过”的反应类型有不同的失败方式。
- **反向 vs 正向。** 反向缩空间，正向辨细节。AIMe 的 MS²KOSMOS 就是把这个接口做到极致：8 亿张预测谱先粗筛，再按实验条件逐个重排[18]。
- **机制 vs 统计。** 图/轨迹回答“这个峰从哪来”，端到端模型回答“这个谱像不像”。前者可审计，后者更准；把两者的分歧摊开，往往比只看一个总分更有用。

![互补证据链：候选生成、正向重排、机制校验、正交确认，四步各有不同的误差来源](/images/structure-to-spectrum/evidence-chain.svg)

*图 2：一条可操作的互补证据链。每一步都可能被下一步推翻，分歧本身就是线索。*

具体到组合，我会优先考虑这几种：

- **SIRIUS/ZODIAC + CFM-ID/AIMe。** 先定分子式和碎裂树，再对候选做正向重排。适合只有高分辨 MS²、没有结构库的场景。
- **MetFrag/MAGMa + 神经图模型。** 一个给可解释的碎片归属，一个补规则漏掉的路径；比较它们对同一批峰的解释是否一致。
- **QCEIMS/QCxMS + 任何启发式。** 只对关键化合物做独立机制校验，不做全量。新骨架、罕见重排、同位素标记最值得跑。
- **多条件/多维度。** 正负离子、不同碰撞能、CCS、保留时间、MS³；目的是让误差去相关，而不是简单增加特征。

条件必须对齐。拿不同碰撞能、不同加合物的谱去算余弦，是把条件差异混进了模型误差。

## 5 一个可操作的流程

如果要把上面的原则落成一个流程，我会按下面的顺序做。更细的路线选择见[《碎裂图怎么建》第 8 节](/writing/fragmentation-graph-methods)。

1. **定分子式与候选空间。** 只有谱时，先用 SIRIUS/ZODIAC 定分子式和碎裂树；有候选库时，用 MetFrag/MAGMa 做初步解释和排序。
2. **在确切实验条件下做正向重排。** 用 CFM-ID、ICEBERG 或 AIMe 预测候选谱，输入相同的加合物、碰撞能和极性。不要拿默认条件的预测谱去比实验谱。
3. **比较碎片级解释，而不是只比总余弦。** 看哪些峰被解释、哪些中性丢失对得上、哪些碎片分子式合理。两条路线对同一个峰给出不同归属，比总分低更值得追。
4. **对分歧最大的峰做机制校验。** 用 MS³、同位素标记、QCEIMS/QCxMS 或标准品，给关键路径提供独立支持。
5. **用正交测量确认。** 保留时间、CCS、NMR、合成标准品；预测谱只能把候选排到前面，不能替它们签字。
6. **报告时区分预测与实验。** 写清楚哪些谱是实验的、哪些是预测的；记录加合物、碰撞能、仪器、模型版本；说明结论属于 MSI 的哪一级。

一个最小组合是：**SIRIUS/ZODIAC 定分子式和树 → CFM-ID/AIMe 做正向重排 → 对分歧最大的峰用 MS³ 或 QCEIMS 校验 → 标准品/合成确认。** 这套流程不便宜，但它把“模型说像”拆成了几个可以分别检查的环节。

## 6 还没解决的问题

**第一，图级基准。** 大多数论文只报谱相似度或 top-k，很少评估碎裂图本身是否正确：节点公式对不对、边上的中性丢失对不对、路径是否化学可行。缺少图级基准，很难判断一个方法是真的更懂碎裂，还是只是更会拟合排行榜。

**第二，强度校准与条件标准化。** 预测谱的强度误差仍然很大，条件输入也不统一。需要更多按碰撞能、加合物、仪器分层的基准，而不是一个混合所有条件的平均余弦。

**第三，同分异构体与立体化学。** 这是正向预测最根本的限制之一。共享骨架的异构体产生几乎相同的碎片，靠 MS² 单独区分本来就困难；把这个问题全部推给模型，是期待错了对象。

**第四，分布外泛化与数据污染。** 模型在训练分布内表现良好，进入新物种、新基质或新电离条件后性能下降。更隐蔽的风险是预测库污染：当大量预测谱被导入参考库，检索结果看似更丰富，实际实验证据并未增加。

**第五，规模与信任。** 8 亿张预测谱的检索空间很有吸引力，但“检索到相似”不等于“鉴定”。规模越大，越需要校准、FDR 和清晰的证据标签，否则只是把假阳性藏得更深。

**第六，评测语言。** top-k、余弦、identification probability、FDR 是四种不同的语言，不能互相替代。把它们分开报告，读者才知道一个结论到底强在哪、弱在哪。

## 7 结语

这个领域正在从“预测一张谱”转向“预测一张可以审计的谱”。

对使用者来说，最重要的不是记住哪个模型在哪个榜上第一，而是知道每个模型的误差从哪里来，然后用另一条误差来源不同的路线去交叉检查。互补不是模型集成的同义词，而是证据链设计：**反向缩空间，正向辨细节，机制给独立支持，正交测量给最终确认。**

对做工具的人来说，可能不是再把余弦提高 0.02，而是让每个峰、每条边、每个候选都能回到它的来源。图越漂亮，越要问它的每一条边凭什么存在。

## 参考文献

<div class="reference-list">
<p>[1] Wolf S, Schmidt S, Müller-Hannemann M, et al. In silico fragmentation for computer assisted identification of metabolite mass spectra. BMC Bioinformatics, 2010, 11: 148. DOI: <a href="https://doi.org/10.1186/1471-2105-11-148">10.1186/1471-2105-11-148</a>.</p>
<p>[2] Ruttkies C, Schymanski E L, Wolf S, et al. MetFrag relaunched: incorporating strategies beyond in silico fragmentation. Journal of Cheminformatics, 2016, 8: 32. DOI: <a href="https://doi.org/10.1186/s13321-016-0115-9">10.1186/s13321-016-0115-9</a>.</p>
<p>[3] Ridder L, van der Hooft J J J, Verhoeven S, et al. Substructure-based annotation of high-resolution multistage MSn spectral trees. Rapid Communications in Mass Spectrometry, 2012, 26: 2461–2471. DOI: <a href="https://doi.org/10.1002/rcm.6364">10.1002/rcm.6364</a>.</p>
<p>[4] Lai Z, Tsugawa H, Wohlgemuth G, et al. Identifying metabolites by integrating metabolome databases with mass spectrometry cheminformatics. Nature Methods, 2018, 15: 53–56. DOI: <a href="https://doi.org/10.1038/nmeth.4512">10.1038/nmeth.4512</a>.</p>
<p>[5] Allen F, Greiner R, Wishart D. Competitive fragmentation modeling of ESI-MS/MS spectra for putative metabolite identification. Metabolomics, 2015, 11: 98–110. DOI: <a href="https://doi.org/10.1007/s11306-014-0676-4">10.1007/s11306-014-0676-4</a>.</p>
<p>[6] Wang F, Liigand J, Tian S, et al. CFM-ID 4.0: more accurate ESI-MS/MS spectral prediction and compound identification. Analytical Chemistry, 2021, 93: 11692–11700. DOI: <a href="https://doi.org/10.1021/acs.analchem.1c01465">10.1021/acs.analchem.1c01465</a>.</p>
<p>[7] Böcker S, Rasche F. Towards de novo identification of metabolites by analyzing tandem mass spectra. Bioinformatics, 2008, 24(16): i49–i55. DOI: <a href="https://doi.org/10.1093/bioinformatics/btn270">10.1093/bioinformatics/btn270</a>.</p>
<p>[8] Böcker S, Dührkop K. Fragmentation trees reloaded. Journal of Cheminformatics, 2016, 8: 5. DOI: <a href="https://doi.org/10.1186/s13321-016-0116-8">10.1186/s13321-016-0116-8</a>.</p>
<p>[9] Dührkop K, Fleischauer M, Ludwig M, et al. SIRIUS 4: a rapid tool for turning tandem mass spectra into metabolite structure information. Nature Methods, 2019, 16: 299–302. DOI: <a href="https://doi.org/10.1038/s41592-019-0344-8">10.1038/s41592-019-0344-8</a>.</p>
<p>[10] Ludwig M, Nothias L F, Dührkop K, et al. Database-independent molecular formula annotation using Gibbs sampling through ZODIAC. Nature Machine Intelligence, 2020, 2: 629–641. DOI: <a href="https://doi.org/10.1038/s42256-020-00234-6">10.1038/s42256-020-00234-6</a>.</p>
<p>[11] Scheubert K, Hufsky F, Petras D, et al. Significance estimation for large scale metabolomics annotations by spectral matching. Nature Communications, 2017, 8: 1494. DOI: <a href="https://doi.org/10.1038/s41467-017-01318-5">10.1038/s41467-017-01318-5</a>.</p>
<p>[12] Goldman S, Li J, Coley C W. Generating molecular fragmentation graphs with autoregressive neural networks. Analytical Chemistry, 2024, 96: 3419–3428. DOI: <a href="https://doi.org/10.1021/acs.analchem.3c04654">10.1021/acs.analchem.3c04654</a>.</p>
<p>[13] Young A, Wang F, Wishart D, et al. FraGNNet: a deep probabilistic model for tandem mass spectrum prediction. arXiv:2404.02360, 2024.</p>
<p>[14] Wei J N, Belanger D, Adams R P, et al. Rapid prediction of electron-ionization mass spectrometry using neural networks. ACS Central Science, 2019, 5: 700–708. DOI: <a href="https://doi.org/10.1021/acscentsci.9b00085">10.1021/acscentsci.9b00085</a>.</p>
<p>[15] Murphy M, Jegelka S, Fraenkel E, et al. Efficiently predicting high resolution mass spectra with graph neural networks. Proceedings of the 40th International Conference on Machine Learning, 2023, PMLR 202.</p>
<p>[16] Zhu R L, Jonas E. Rapid approximate subset-based spectra prediction for electron ionization–mass spectrometry. Analytical Chemistry, 2023, 95: 2653–2663. DOI: <a href="https://doi.org/10.1021/acs.analchem.2c02093">10.1021/acs.analchem.2c02093</a>.</p>
<p>[17] Bushuiev R, Bushuiev A, Samusevich R, et al. Self-supervised learning of molecular representations from millions of tandem mass spectra using DreaMS. Nature Biotechnology, 2026, 44: 630–640. DOI: <a href="https://doi.org/10.1038/s41587-025-02663-3">10.1038/s41587-025-02663-3</a>.</p>
<p>[18] Acikalin U U, Feng D, Ferber A M, et al. Charting the small-molecule universe from mass spectra with neuro-symbolic AI. bioRxiv, 2026. DOI: <a href="https://doi.org/10.64898/2026.08.05.743095">10.64898/2026.08.05.743095</a>.</p>
<p>[19] Bauer C A, Grimme S. How to compute electron ionization mass spectra from first principles. Journal of Physical Chemistry A, 2016, 120: 3755–3766. DOI: <a href="https://doi.org/10.1021/acs.jpca.6b02907">10.1021/acs.jpca.6b02907</a>.</p>
<p>[20] Koopman J, Grimme S. From QCEIMS to QCxMS: a tool to routinely calculate CID mass spectra using molecular dynamics. Journal of the American Society for Mass Spectrometry, 2021, 32: 1735–1751. DOI: <a href="https://doi.org/10.1021/jasms.1c00098">10.1021/jasms.1c00098</a>.</p>
</div>
