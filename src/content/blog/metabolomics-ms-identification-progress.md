---
title: '代谢组小分子质谱鉴定研究进展：从谱库匹配到可校准的结构推断'
description: '非靶向代谢组学中，多数质谱特征仍无法获得可靠身份。本文沿“测量—参考—推断—置信”证据链，综述 DDA/DIA、离子淌度、谱库与预测谱、分子网络、结构生成及 FDR 控制的研究进展，并讨论同分异构体、新化学空间与评测可复现性等未解问题。'
pubDate: 2026-12-01
category: '科研'
tags: ['质谱', '代谢组学', '小分子鉴定', 'AI for Science', '综述']
---

**摘要**：非靶向液相色谱-串联质谱（LC-MS/MS）是代谢组学小分子分析的核心技术，但参考谱库覆盖有限、同分异构体难以区分、注释置信度缺乏统一标度，使大量检测特征长期处于“可测而不可认”的状态。本文以代谢物鉴定的证据链为框架，梳理测量端（DDA/DIA、离子淌度、MS³/EAD）、参考端（实验谱库、预测谱、自监督表示、分子网络）、推断端（分子式与指纹预测、库检索、de novo 结构生成）和置信端（MSI 级别、identification probability、FDR）的研究进展。分析表明，该领域的瓶颈正在从“能否生成候选结构”转向“能否给出可校准、可复查的结构结论”。本文进一步讨论同分异构体、新化学空间、数据偏差与评测规范等关键问题，并提出以正交测量、证据链报告和开放基准为核心的发展方向。

**关键词**：代谢组学；质谱；小分子鉴定；代谢物注释；离子淌度；机器学习；假发现率

## 1 引言

代谢组学旨在对生物体系中的小分子进行系统定性与定量，其测量结果与细胞、组织及个体的功能状态直接相关。近年来，该领域已从单细胞尺度扩展到人群尺度，成为连接基因型、环境暴露与表型的重要桥梁[1]。在各类分析平台中，液相色谱-串联质谱（LC-MS/MS）凭借灵敏度、覆盖范围和结构信息，成为非靶向代谢组学的主流选择[2]。

然而，“检测到”与“鉴定出”之间仍存在显著鸿沟。一份复杂生物样本通常可检出数千至数万个代谢特征，但通过 MS² 谱库匹配获得注释的比例通常只有 10%–20%[3]；能够与真实标准品在同条件下比对确认的比例更低。2025 年，十个实验室对同一份 Ashwagandha 提取物的 12 套数据进行独立注释，最终仅形成包含 142 个推定化合物、13 个标准品确证结果的共识清单，而各团队只报告了其中 24%–57%[4]。这一结果说明，鉴定瓶颈不仅来自仪器灵敏度或算法性能，也来自证据标准与离子归属的不一致。

与此同时，不规范的注释仍在文献中反复出现。Theodoridis 等系统梳理了非靶向代谢组学中的常见错误，包括仅凭精确质量匹配数据库、将预测谱当作实验参考谱、在缺乏手性分离时报告立体化学、以及整张注释表不标注置信级别等[5]。这些问题的共同根源，是将“候选”误当成“身份”。

因此，本文将代谢物鉴定视为一条由测量、参考、推断和置信四层构成的证据链，并据此综述近年进展。与按软件或按年份罗列方法不同，这一框架强调每一层能够提供什么证据、引入何种误差，以及下游结论在何处可能被悄然改写。本文第二节界定鉴定层级与证据链；第三至第六节分别讨论四个层面的技术进展；第七节总结尚未解决的问题并展望发展方向。

## 2 代谢物鉴定的证据层级

### 2.1 MSI 四级方案与五级置信方案

代谢组学中最常被引用的鉴定标准，是代谢组学标准计划（Metabolomics Standards Initiative，MSI）于 2007 年提出的四级方案[6,7]。Level 1 要求待测物与真实标准品在相同仪器、相同色谱条件下比对，保留时间、MS² 和精确质量等至少两个正交性质一致；Level 2 为基于理化性质或公共谱库的推定注释；Level 3 为推定化合物类别；Level 4 为可区分但结构未知的特征。

需要指出的是，文献中广泛使用的 Level 2a/2b 并非 2007 年 MSI 四级方案的原始内容，而是 Schymanski 等针对高分辨质谱提出的五级置信方案[8]。该方案将 Level 1 定义为标准品确证，Level 2a 为谱库匹配，Level 2b 为诊断碎片或电离行为支持的结构，Level 3 为候选结构，Level 4 为明确分子式，Level 5 为精确质量。由于两套体系常被混用，本文在涉及 2a/2b 时按 Schymanski 方案表述，其余情况沿用 MSI 的四级框架。Sumner 等随后提出的定量与字母数字标识体系，则尝试用可加权的证据项替代纯定性分级[9]。

### 2.2 注释覆盖与常见偏差

即便采用较宽松的 Level 2 标准，非靶向代谢组学的注释覆盖仍然有限。一项 2026 年的综述指出，基于 MS² 谱库匹配的注释通常只覆盖 10%–20% 的检测特征，其余 80%–90% 的特征仍包含潜在的生物学信息，却难以进入机制讨论[3]。多实验室对比进一步显示，不同团队对同一数据的注释交集远小于各自的报告量，离子加合物与源内碎片的错误归属是主要瓶颈之一[4]。

这些偏差并不完全由算法性能造成。参考谱库的实验条件与查询谱不匹配、同分异构体共享碎片、低丰度离子未被触发碎裂、以及软件默认参数未经审查，都会系统性地改变注释结果。更严重的是，当预测谱被批量导入参考库而不加区分时，检索结果会显得更丰富，实际实验证据却没有增加[5]。因此，评价一项鉴定方法时，首先应明确其目标层级、搜索空间与证据来源，而不是只看候选列表的长度。

### 2.3 证据链框架

本文将鉴定过程拆解为四个相互约束的层面（图 1）。**测量层**决定哪些离子被碎裂、以何种分辨率与正交维度被记录；**参考层**决定候选结构从多大的化学空间中产生；**推断层**负责分子式、指纹、候选结构与排名的生成；**置信层**则判断这些候选能否被写成可引用的结论。四层之间并非简单的流水线：参考层的覆盖会限制推断层的上限，置信层的校准又会反过来暴露测量与参考层的不足。

![代谢物鉴定的四层证据链：测量、参考、推断、置信；每一层提高上限，也引入新的失败模式](/images/metabolomics-identification/evidence-chain.svg)

*图 1：代谢物鉴定的四层证据链。算法主要工作在推断层，无法补回未被采集的碎片，也无法替代标准品验证。*

表 1 汇总了常用鉴定层级及其证据要求。需要强调的是，层级越高并不自动意味着结论越可靠；一个标注为 Level 1 的结果如果标准品来源、色谱条件或离子归属存在错误，其可靠性仍可能低于一个证据充分的 Level 2 注释。层级只是对证据类型的概括，而不是对证据质量的保证。

*表 1：常用鉴定层级、证据要求与常见误用。*

| 层级 | 最低证据要求 | 对应结论 | 常见误用 |
| --- | --- | --- | --- |
| MSI Level 1 | 标准品同条件比对，至少两个正交性质一致 | 已鉴定 | 无标准品或条件不一致仍称 Level 1 |
| MSI Level 2 | 公共/内部谱库匹配，或理化性质支持 | 推定注释 | 将预测谱或单一精确质量视为谱库证据 |
| MSI Level 3 | 化合物类别或部分结构证据 | 推定类别 | 将类别写成具体结构 |
| MSI Level 4 | 可区分但结构未知 | 未知特征 | 将未知特征计入已鉴定列表 |
| Schymanski 2a | 谱库匹配 | 可能结构 | 与 MSI Level 2 混用而不说明 |
| Schymanski 2b | 诊断碎片或电离行为 | 可能结构 | 将单一诊断离子视为充分证据 |

*注：MSI 为 2007 年提出的四级方案；Schymanski 2a/2b 属于 2014 年五级置信方案，二者不宜不加说明地混用。*

## 3 测量端：正交维度与采集策略

### 3.1 DDA 与 DIA

数据依赖采集（DDA）根据一级谱强度选择前体进行碎裂，单张 MS² 通常对应较纯的前体，但低丰度、共流出或瞬时信号容易漏采。数据非依赖采集（DIA）将质量范围划分为若干窗口并全部碎裂，覆盖更完整，却会产生多个前体共隔离的嵌合谱，需要去卷积才能还原为每个前体的谱图[10]。

MS-DIAL 5 是这一方向的代表性工作。它将 DDA、SWATH、AIF 与离子淌度数据纳入统一处理框架，通过 MS2Dec 等算法进行去卷积，并支持多套谱库与多级别注释；2024 年的版本进一步整合了电子激活解离（EAD）与质谱成像数据[10]。一项 2025 年的对比研究显示，DIA 在复杂脂质样本中检出的特征数比 DDA 多约 18%[11]。但 DIA 的收益并非无条件：窗口越宽、样本越复杂，嵌合谱去卷积的假阳性与假阴性就越难控制。

### 3.2 离子淌度与碰撞截面

离子淌度（IM）在色谱与质谱之间增加一个基于气相碰撞截面（CCS）的分离维度。CCS 与分子形状、电荷状态相关，在标准化校准条件下具有较好的跨平台可比性；一项针对人血浆脂质的研究中，超过 90% 的 CCS 在不同商品化 IM 平台间偏差小于 1%[12]。预测模型的误差通常在 1%–2%，已可用于候选筛选和部分同分异构体排除[13]。

四维代谢组学由此成为可能：保留时间、精确质量、CCS 与 MS² 共同参与匹配。Met4DX 构建了包含 13 万余个代谢物的四维库，并将 CCS 与 MS² 纳入统一打分[14]。在脂质、同分异构体和低丰度代谢物分析中，增加 CCS 维度确实能够挽回部分仅凭 MS² 无法区分的案例。

但 CCS 的引入同样伴随新的校准负担。实验 CCS 库的覆盖远小于 MS² 谱库，不同 IM 技术的校准流程尚未统一，预测 CCS 对训练集中缺乏相似骨架的分子误差明显增大[13]。因此，增加一个维度并不自动等于增加一个正确率；它同时增加了一个需要参考值、校准流程和元数据支持的变量。

### 3.3 MS³ 与电子激活解离

当一级 MS² 的信息不足时，另一类策略是改变碎裂方式而非简单增加维度。EAD 通过电子转移或电子电离产生与碰撞诱导解离不同的碎片，对脂质双键位置、酰基链结构等问题具有独特价值；MS³ 则通过连续碎裂为同分异构体提供更多约束[10]。这些方法目前更多应用于脂质组和结构脂质学，通量与数据解读仍是限制其常规化的主要因素。

总体而言，测量端决定了鉴定的信息上限。若某个特征从未被碎裂，或 MS² 被共隔离严重污染，后续任何算法都无法可靠恢复其结构。**测量策略的选择，本质上是在覆盖率、谱图纯度与正交信息之间做权衡。**

## 4 参考端：实验谱库、预测谱与网络

### 4.1 实验谱库

实验参考谱库仍是最直接的证据来源。METLIN 目前收录约 96 万个真实标准品的 MS² 数据，覆盖代谢物、脂质、药物、天然产物和环境污染物[15]；NIST、MoNA、MassBank 与 GNPS 则提供了另一批公开或商业参考谱[16,17]。XCMS-METLIN 等平台将谱库检索与数据处理整合，降低了大规模匹配的操作门槛[18]。

然而，96 万标准品仍不到 PubChem 已知化学空间的 1%[19]。参考谱库覆盖的是“已知且有人测过”的分子，而不是“已知”的全部，更不是“存在”的全部。此外，谱库匹配依赖碰撞能量、电离模式、仪器类型等条件的一致性；在条件不匹配时，高余弦分数也可能对应错误结构。

### 4.2 预测谱与计算碎裂

为扩展可检索空间，计算碎裂与深度学习谱预测成为重要补充。CFM-ID、MetFrag 等方法都从候选结构出发枚举断裂路径，但工作方向不同：CFM-ID 以竞争碎裂模型正向预测谱图与碎片强度，MetFrag 则用规则化碎裂生成理论碎片，并与实验峰匹配以排序候选[20,21]；NEIMS 等神经网络模型则直接学习“结构→谱”的映射[22]。2026 年，Acikalin 等提出神经-符号框架 AIMe，为 PubChem 中上亿个结构预测多张 MS² 谱，构建了超过 8 亿张预测谱的可检索空间，规模比实验库大约三个数量级[23]。

预测谱的价值在于把“查谱库”扩展为“查化学空间”，使参考库未收录的已知结构也能进入候选。但其证据地位必须明确：预测谱是模型推理产物，不是实验观测。AIMe 将自身定位为 contextualization（情境化）而非 identification，强调输出的是未知物在已知化学空间中的邻域，而不是确定身份[23]。若将预测谱与实验谱混合检索且不加标注，假阳性会以难以察觉的方式进入注释表[5]。

### 4.3 自监督表示

另一条路线不直接预测谱，而是学习谱的低维表示。DreaMS 使用 transformer 在 GNPS 挖掘的海量未注释谱上进行自监督预训练，通过掩码峰重建与保留顺序预测获得分子表示；其 GeMS 数据集最多包含 7 亿张原始谱，清洗后约 2400 万张用于训练，并构建了包含 2.01 亿张谱的 DreaMS Atlas[24]。

这种表示可用于谱图相似度计算、分子性质预测和跨条件聚类，尤其适合缺乏参考谱的天然产物与环境污染物。但表示不是身份：嵌入空间中的邻近关系只能说明“结构可能相关”，不能区分共享同一 MS² 的同分异构体。下游仍需接指纹预测、库检索或生成模型，并接受相应的校准误差。

### 4.4 分子网络与知识传播

分子网络通过碎片相似度将谱图连接为网络，以已知分子为锚点，为未知节点提供结构线索。GNPS 及其特征基分子网络（FBMN）、离子身份分子网络（IIMN）已成为非靶向代谢组学的常用工具[17,25,26]。MetDNA3 进一步将代谢反应关系引入网络，通过递归传播扩展注释；在作者基准中，平均注释覆盖率由 39.9% 提升至 68.1%，Top-3 正确率 84.4%，估计 FDR 约 15.6%[27]。

网络方法的优势在于不要求每个节点独立命中谱库，但网络越密，错误传播也越快。同一研究中，随着网络从代谢反应网络扩展到结构相似网络和全连接网络，注释准确率由 73.3% 降至 65.1% 再降至 58.3%，估计 FDR 由 15.8% 升至 36.4% 和 44.5%[27]。这说明邻居关系只能作为线索，传播链越长，越需要独立的负对照与置信评估。

表 2 对上述参考策略进行了比较。不同策略并非互斥：实验谱库提供高置信锚点，预测谱扩展候选空间，自监督表示改善相似度度量，分子网络提供上下文约束。合理的流程通常需要组合多种证据，而不是依赖单一来源。

*表 2：主要参考策略及其证据性质。*

| 策略 | 代表方法 | 主要输出 | 证据性质 | 主要限制 |
| --- | --- | --- | --- | --- |
| 实验谱库检索 | METLIN、NIST、MoNA、GNPS | 已知分子匹配 | 实验观测 | 库覆盖有限；条件需匹配 |
| 计算碎裂与谱预测 | CFM-ID、MetFrag | 预测谱或碎片归属 | 模型预测/规则推断 | 组合爆炸；机制简化 |
| 分子指纹与结构库 | SIRIUS/CSI:FingerID、CANOPUS | 结构候选、化合物类别 | 预测 + 库检索 | 依赖分子式与结构库 |
| 生成式结构 | MSNovelist、MIST、DiffMS | 库外新结构候选 | 模型生成 | top-1 仍低；需实验验证 |
| 分子网络 | GNPS/FBMN、MetDNA3 | 邻居传播注释 | 关系推断 | 网络密度带来错误传播 |
| 自监督表示 | DreaMS | 相似度、性质、嵌入 | 表示学习 | 表示不等于身份 |

## 5 推断端：从分子式到候选结构

### 5.1 分子式、指纹与结构库检索

SIRIUS 系列是当前集成度较高的结构注释流程：先由同位素与碎裂模式推断分子式（SIRIUS + ZODIAC），再由 CSI:FingerID 预测分子指纹并在结构库中检索，CANOPUS 在无库命中时预测化合物类别，MSNovelist 则在库外生成结构[28,29,30]。SIRIUS 6 进一步整合了谱库检索、COSMIC 置信分、PubChem 回退搜索与类似物谱库检索[31]。

这一流程的核心价值不在于某个模型“更准”，而在于将结构注释拆解为可检查的中间量：分子式是否合理、指纹预测了哪些子结构、哪些碎片支持该子结构、候选在结构库中的排名如何。研究者可以沿这些中间量定位结论变弱的环节。对于天然产物和“未知的已知物”，这种可解释的分层流程通常比端到端生成更可控。

### 5.2 计算碎裂与候选排序

CFM-ID 通过竞争碎裂模型预测谱图并与实验谱比较；MetFrag 则枚举理论碎片并直接匹配实验峰，对同分子式候选排序[20,21]。不同方法在枚举单位、剪枝策略和打分函数上差异很大，详见[《碎裂图怎么建：从 MetFrag 到 ICEBERG》](/writing/fragmentation-graph-methods)。这类方法的价值在于提供机制层面的解释：某个碎片是否可能由候选结构产生，哪些中性丢失与官能团一致。其局限也很明确：碎裂规则难以覆盖重排、环化和多步级联反应，候选空间随分子式和元素组成迅速膨胀，打分结果对参数与参考谱质量敏感。

### 5.3 De novo 结构生成

生成式方法不要求答案存在于结构库中，而是直接生成 SMILES 或分子图。MSNovelist 将指纹预测与序列解码结合[30]；MIST 使用化学式感知的 transformer 进行指纹预测[32]；DiffMS 则以扩散模型生成分子图[33]。MassSpecGym 将这类任务标准化为 de novo 生成、候选检索和谱图模拟三个挑战，并采用骨架划分以降低训练集与测试集的结构重叠[34]。

尽管方法不断演进，de novo 生成的绝对性能仍然有限。MassSpecGym 初始基线的 top-1 准确率仅为 1%–2%，后续生成模型虽有所提升，仍多处于个位数百分比范围[33,34]。这意味着生成模型输出的主要是“可能的骨架”，而非可直接采信的结构。其真正价值在于为库外分子提供可验证的候选，缩小后续合成或标准品验证的搜索空间。

### 5.4 候选检索与重排

当候选空间由分子式或结构库限定时，任务从“生成”转变为“排序”。JESTR 通过联合嵌入空间对候选分子进行排序[35]；GLMR 则以生成式建模提升谱到结构的检索能力[36]。在候选库给定、分子式正确、目标确实在库内的条件下，这类方法可以显著提高 top-1 命中率。

但这一条件在真实样本中往往不成立：分子式可能推断错误，目标可能不在库内，同分异构体可能共享几乎相同的 MS²。因此，检索式方法的性能提升不能直接外推为“未知物鉴定能力”。**候选库内的排序精度与开放化学空间中的鉴定能力，是两个不同的问题。**

### 5.5 生成与检索的混合流程

较为务实的方案是将生成与检索结合：先用分子式、网络或谱库缩小候选空间，再用生成模型补充库外结构，最后以预测谱或指纹重新排序。AIMe 的 MS²KOSMOS 是这一思路的极端实现：以 8 亿张预测谱进行粗筛，再在具体实验条件下逐个重排。在作者为 CASMI 构造的 decoy 集上，其 top-1 为 35.6%，top-10 为 64.4%[23]。这一结果说明混合流程能够有效扩展候选覆盖，但距离高置信鉴定仍有明显差距。

## 6 置信端：从分数到可校准的概率

### 6.1 MSI 级别与 identification probability

MSI 与 Schymanski 层级提供了定性沟通框架，但无法直接回答“在给定数据库和容差下，这个注释有多大的错误概率”。Metz 等提出 identification probability 的概念：若一次测量在给定精度下匹配到数据库中的 N 个候选，则在缺乏其他证据时，随机选取一个候选正确的概率为 1/N[37]。这一指标将搜索空间显式纳入置信度，使不同数据库规模下的注释具有可比性。

例如，同一张谱在 HMDB 中匹配到 3 个候选，与在 PubChem 中匹配到 300 个候选，其 1/N 相差两个数量级。该指标并不替代 MSI 层级，而是为层级提供定量补充：层级说明证据类型，1/N 说明在当前搜索空间中的歧义程度。

### 6.2 假发现率控制

蛋白质组学中的 target-decoy 策略已被引入代谢物注释。Scheubert 等证明，通过构造与真实谱分数分布相匹配的 decoy 谱，可以在大规模谱库匹配中估计 FDR[38]。由于代谢物结构空间难以像肽段那样简单反转，decoy 的构造成为关键难点。现有策略包括谱图随机化、碎片树扰动、极性切换、镜像谱、second-rank 命中以及基于离子熵的方法[39,40]。

Matsuda 比较多种策略后发现，second-rank 方法估计的 FDR 最接近预设的真实值（0.05），并据此在 5% FDR 下对人类 DDA 数据进行了注释[39]。基于离子熵的 decoy 方法则在多个公开数据集上表现出更高的估计精度[40]。网络传播方法也开始报告 FDR，例如 MetDNA3 在其基准中给出约 15.6% 的估计值[27]。

需要区分 FDR 与单条注释的可信度。5% FDR 描述的是整张注释表的预期错误比例，而不是每条注释各有 95% 的概率正确；它高度依赖搜索空间、decoy 质量与打分函数。将 q-value 直接解释为单条结构的后验概率，是常见的误读。

### 6.3 报告规范与可复现性

置信度只有在完整报告中才能被验证。mzTab-M 为定量代谢组学结果提供了标准交换格式[41]，MetaboLights 等仓库支持原始数据与元数据归档[42]，Alseekh 等则给出了覆盖采样、提取、采集、注释与定量的报告指南[2]。2026 年的综述进一步列出了注释与鉴定中的常见报告缺陷，并强调所有注释都应标注置信级别[5]。

表 3 给出本文建议的最低报告字段。其核心原则是：任何结构结论都应能回溯到具体证据、具体搜索空间和具体参数，而不是只留下一个软件输出的名称。

*表 3：代谢物鉴定建议报告的最低字段。*

| 报告项 | 建议内容 | 目的 |
| --- | --- | --- |
| 采集与仪器 | 色谱条件、电离模式、碰撞能、分辨率、IM/CCS 校准 | 判断谱图可比性 |
| 参考空间 | 谱库/结构库名称与版本、候选数量、是否含预测谱 | 界定搜索空间 |
| 匹配参数 | 质量容差、碎片容差、最小匹配峰数、打分阈值 | 支持结果复算 |
| 候选与证据 | 候选结构、支持碎片、中性丢失、正交性质 | 展示证据链 |
| 置信度 | MSI/Schymanski 级别、1/N、FDR 或 q-value | 量化歧义 |
| 验证与数据 | 标准品/合成验证、原始谱图、处理代码 | 支持独立复核 |

## 7 挑战与展望

在讨论具体问题之前，图 2 概括了从检测特征到可引用鉴定的信息损失结构。每一道门都会丢失信息，而下游只能基于剩余部分做判断。这也是“再增加一个模型”无法单独解决鉴定问题的根本原因。

![从检测特征到可引用鉴定的四道门：采集、参考、推断、验证，每道门都有不可逆的信息损失](/images/metabolomics-identification/funnel.svg)

*图 2：从信号到身份的漏斗。比例为示意，不同样本、平台与判定标准差异很大。*

### 7.1 同分异构体与立体化学

同分异构体是当前最硬的限制之一。位置异构、顺反异构与手性异构体可能具有几乎相同的 MS²，CCS 与保留时间只能分开其中一部分。EAD、MS³、低温红外与核磁共振可提供额外约束，但通量、灵敏度与数据解读仍是瓶颈[10]。**仅依靠 LC-MS/MS 与更大的参考库，难以系统解决立体化学问题。** 在缺乏正交证据时，将候选结构表述为“推定”而非“确认”，是更负责任的做法。

### 7.2 新化学空间

参考库与结构库均未覆盖的分子，才是真正的“unknown unknowns”。生成模型可以提出合理结构，网络可以给出结构家族，但最终确认仍需合成、标准品或独立光谱。AIMe 在小鼠样本中识别出大环多胺衍生物候选，最终也依赖合成验证[23]。生成模型降低的是“值得合成哪些候选”的成本，而非“是否需要进行验证”的门槛。

### 7.3 数据偏差与预测库污染

METLIN 的 96 万标准品仍不到 PubChem 的 1%，天然产物、脂质、药物代谢物与环境转化产物各有覆盖盲区[15,19]。模型在训练分布内表现良好，进入新物种、新基质或新电离条件后性能会下降。更隐蔽的风险是预测库污染：当大量预测谱被导入参考库，检索结果看似更丰富，实际实验证据并未增加，反而可能放大系统性偏差[5]。因此，预测谱与实验谱必须在数据库和结果层明确区分。

### 7.4 评测与可复现性

MassSpecGym 为该领域提供了较规范的基准，但评测生态仍不完善：预处理流程不统一、负对照不公开、骨架划分尚未推广到足够多的数据集，候选召回率与鉴定准确率也常被混为一谈[34,43]。不同论文使用不同的库、容差与 top-k，数字很容易呈现“进步”的外观。建立跨数据集的统一评测、公开 decoy 集与可复现流程，比继续刷新单一排行榜更具长期价值。

### 7.5 自动化与智能体

近年来，工具编排型智能体开始进入质谱分析：它们调用谱库、分子式推断、碎裂解释与结构检索工具，将原本需要人工串联的流程自动化。AIMe 则进一步将神经-符号预测与大规模检索结合[23]。这类系统能够显著降低流程操作成本，但并未改变证据的来源：谱库命中仍是实验证据，预测谱仍是模型输出，网络传播仍是关系推断。智能体可以更快地摊开证据，却不能替研究者制造证据。

### 7.6 发展方向

基于上述分析，本文认为该领域将沿三个方向演进。

**其一，从“最佳候选”转向“可校准的注释”。** 有价值的输出不应只是一个结构，而应同时包含候选列表、支持证据、搜索空间、identification probability 或 FDR，以及可推翻该结论的正交实验。MSI/Schymanski 级别仍应报告，但它应是证据链的摘要，而非唯一质量标签。

**其二，从“更多谱”转向“匹配的正交测量”。** 预测谱与自监督模型会继续扩展可检索空间，但真正的增益来自测量与计算的协同：采集阶段考虑 CCS、保留时间与 MS³ 的可获得性，预测阶段使用与实验一致的条件，报告阶段完整记录校准与参数。正交维度只有在可校准、可复现时才构成证据。

**其三，从“模型竞赛”转向“基础设施”。** 开放的参考谱、公开的负对照、可复现的流程与统一的报告格式，比再提高一个百分点的 top-1 更能改变领域实践。代谢组学的“暗物质”不会由单一模型照亮，而需要社区持续公开标准品、失败案例与分析参数，逐步画出可靠的化学空间边界。

## 8 结论

代谢组学小分子质谱鉴定已从早期的谱库匹配，发展为测量、参考、推断与置信多层协同的证据体系。DIA 与离子淌度提高了测量覆盖与正交性，实验谱库、预测谱、自监督表示与分子网络扩展了可检索空间，SIRIUS 等集成流程与生成式模型增强了候选推断能力，identification probability 与 FDR 则为置信度提供了可量化的语言。

但真正的瓶颈并未消失：同分异构体仍难以区分，库外新化学仍需实验验证，数据偏差与评测不规范仍在削弱结论的可比性。**鉴定不是给峰一个名字，而是给名字一条可复查的证据链。** 未来的进展，将更多体现为证据链的校准与基础设施的完善，而非单一算法指标的提升。

**利益冲突声明**：本文作者声明不存在利益冲突。

## 参考文献

<div class="reference-list">
<p>[1] Alexandrov T, Zamboni N. Metabolomics across scales: from single cells to population studies. Nature, 2026, 652: 313–320. DOI: <a href="https://doi.org/10.1038/s41586-026-10277-1">10.1038/s41586-026-10277-1</a>.</p>
<p>[2] Alseekh S, Aharoni A, Brotman Y, et al. Mass spectrometry-based metabolomics: a guide for annotation, quantification and best reporting practices. Nature Methods, 2021, 18: 747–756. DOI: <a href="https://doi.org/10.1038/s41592-021-01197-1">10.1038/s41592-021-01197-1</a>.</p>
<p>[3] Wang X, Liu Y, Jiang C, et al. TidyMass2: advancing LC-MS untargeted metabolomics through metabolite origin inference and metabolic feature-based functional module analysis. Nature Communications, 2026, 17: 1755. DOI: <a href="https://doi.org/10.1038/s41467-026-68464-7">10.1038/s41467-026-68464-7</a>.</p>
<p>[4] Houriet J, Manwill P K, Magaña A A, et al. Multilaboratory untargeted mass spectrometry metabolomics collaboration to identify bottlenecks and comprehensively annotate a single dataset. Analytical Chemistry, 2025, 97: 16110–16122. DOI: <a href="https://doi.org/10.1021/acs.analchem.4c05577">10.1021/acs.analchem.4c05577</a>.</p>
<p>[5] Theodoridis G, Fiehn O, Holčapek M, et al. What&#x27;s in a name? Metabolite identification: challenges and pitfalls in untargeted metabolomics. Metabolomics, 2026, 22: 22. DOI: <a href="https://doi.org/10.1007/s11306-025-02387-0">10.1007/s11306-025-02387-0</a>.</p>
<p>[6] Fiehn O, Robertson D, Griffin J, et al. The metabolomics standards initiative (MSI). Metabolomics, 2007, 3: 175–178. DOI: <a href="https://doi.org/10.1007/s11306-007-0070-6">10.1007/s11306-007-0070-6</a>.</p>
<p>[7] Sumner L W, Amberg A, Barrett D, et al. Proposed minimum reporting standards for chemical analysis. Metabolomics, 2007, 3: 211–221. DOI: <a href="https://doi.org/10.1007/s11306-007-0082-2">10.1007/s11306-007-0082-2</a>.</p>
<p>[8] Schymanski E L, Jeon J, Gulde R, et al. Identifying small molecules via high resolution mass spectrometry: communicating confidence. Environmental Science &amp; Technology, 2014, 48: 2097–2098. DOI: <a href="https://doi.org/10.1021/es5002105">10.1021/es5002105</a>.</p>
<p>[9] Sumner L W, Lei Z, Nikolau B J, et al. Proposed quantitative and alphanumeric metabolite identification metrics. Metabolomics, 2014, 10: 1047–1049. DOI: <a href="https://doi.org/10.1007/s11306-014-0739-6">10.1007/s11306-014-0739-6</a>.</p>
<p>[10] Takeda H, Matsuzawa Y, Takeuchi M, et al. MS-DIAL 5 multimodal mass spectrometry data mining unveils lipidome complexities. Nature Communications, 2024, 15: 9903. DOI: <a href="https://doi.org/10.1038/s41467-024-54137-w">10.1038/s41467-024-54137-w</a>.</p>
<p>[11] El Boudlali H, Lehmicke L, Ceglarek U. High-resolution accurate mass-mass spectrometry based untargeted metabolomics: reproducibility and detection power across data-dependent acquisition, data-independent acquisition, and AcquireX. Computational and Structural Biotechnology Journal, 2025, 27: 2412–2423. DOI: <a href="https://doi.org/10.1016/j.csbj.2025.05.046">10.1016/j.csbj.2025.05.046</a>.</p>
<p>[12] George A C, Schmitz I, Rouvière F, et al. Interplatform comparison between three ion mobility techniques for human plasma lipid collision cross sections. Analytica Chimica Acta, 2024, 1304: 342535. DOI: <a href="https://doi.org/10.1016/j.aca.2024.342535">10.1016/j.aca.2024.342535</a>.</p>
<p>[13] Ross D H, Bhotika H, Zheng X, et al. Computational tools and algorithms for ion mobility spectrometry-mass spectrometry. Proteomics, 2024, 24: e2200436. DOI: <a href="https://doi.org/10.1002/pmic.202200436">10.1002/pmic.202200436</a>.</p>
<p>[14] Luo M, Yin Y, Zhou Z, et al. A mass spectrum-oriented computational method for ion mobility-resolved untargeted metabolomics. Nature Communications, 2023, 14: 1813. DOI: <a href="https://doi.org/10.1038/s41467-023-37539-0">10.1038/s41467-023-37539-0</a>.</p>
<p>[15] Aisporna A, Webb B, Uritboonthai W, et al. Adaptive modeling of tandem mass spectrometry data: creation of the METLIN 960K MRM database. Analytical Chemistry, 2025, 97: 24586–24595. DOI: <a href="https://doi.org/10.1021/acs.analchem.5c04639">10.1021/acs.analchem.5c04639</a>.</p>
<p>[16] Bittremieux W, Wang M, Dorrestein P C. The critical role that spectral libraries play in capturing the metabolomics community knowledge. Metabolomics, 2022, 18: 94. DOI: <a href="https://doi.org/10.1007/s11306-022-01947-y">10.1007/s11306-022-01947-y</a>.</p>
<p>[17] Wang M, Carver J J, Phelan V V, et al. Sharing and community curation of mass spectrometry data with Global Natural Products Social Molecular Networking. Nature Biotechnology, 2016, 34: 828–837. DOI: <a href="https://doi.org/10.1038/nbt.3597">10.1038/nbt.3597</a>.</p>
<p>[18] Giera M, Aisporna A, Uritboonthai W, et al. XCMS-METLIN: data-driven metabolite, lipid, and chemical analysis. Molecular Systems Biology, 2024, 20: 1153–1155. DOI: <a href="https://doi.org/10.1038/s44320-024-00063-4">10.1038/s44320-024-00063-4</a>.</p>
<p>[19] Xue J, Guijas C, Benton H P, et al. METLIN MS2 molecular standards database: a broad chemical and biological resource. Nature Methods, 2020, 17: 953–954. DOI: <a href="https://doi.org/10.1038/s41592-020-0942-5">10.1038/s41592-020-0942-5</a>.</p>
<p>[20] Allen F, Greiner R, Wishart D. Competitive fragmentation modeling of ESI-MS/MS spectra for putative metabolite identification. Metabolomics, 2015, 11: 98–110. DOI: <a href="https://doi.org/10.1007/s11306-014-0676-4">10.1007/s11306-014-0676-4</a>.</p>
<p>[21] Ruttkies C, Schymanski E L, Wolf S, et al. MetFrag relaunched: incorporating strategies beyond in silico fragmentation. Journal of Cheminformatics, 2016, 8: 32. DOI: <a href="https://doi.org/10.1186/s13321-016-0115-9">10.1186/s13321-016-0115-9</a>.</p>
<p>[22] Wei J N, Belanger D, Adams R P, et al. Rapid prediction of electron-ionization mass spectrometry using neural networks. ACS Central Science, 2019, 5: 700–708. DOI: <a href="https://doi.org/10.1021/acscentsci.9b00085">10.1021/acscentsci.9b00085</a>.</p>
<p>[23] Acikalin U U, Feng D, Ferber A M, et al. Charting the small-molecule universe from mass spectra with neuro-symbolic AI. bioRxiv, 2026. DOI: <a href="https://doi.org/10.64898/2026.08.05.743095">10.64898/2026.08.05.743095</a>.</p>
<p>[24] Bushuiev R, Bushuiev A, Samusevich R, et al. Self-supervised learning of molecular representations from millions of tandem mass spectra using DreaMS. Nature Biotechnology, 2026, 44: 630–640. DOI: <a href="https://doi.org/10.1038/s41587-025-02663-3">10.1038/s41587-025-02663-3</a>.</p>
<p>[25] Nothias L F, Petras D, Schmid R, et al. Feature-based molecular networking in the GNPS analysis environment. Nature Methods, 2020, 17: 905–908. DOI: <a href="https://doi.org/10.1038/s41592-020-0933-6">10.1038/s41592-020-0933-6</a>.</p>
<p>[26] Schmid R, Petras D, Nothias L F, et al. Ion identity molecular networking for mass spectrometry-based metabolomics in the GNPS environment. Nature Communications, 2021, 12: 3832. DOI: <a href="https://doi.org/10.1038/s41467-021-23953-9">10.1038/s41467-021-23953-9</a>.</p>
<p>[27] Zhang H, Zeng X, Yin Y, et al. Knowledge and data-driven two-layer networking for accurate metabolite annotation in untargeted metabolomics. Nature Communications, 2025, 16: 8118. DOI: <a href="https://doi.org/10.1038/s41467-025-63536-6">10.1038/s41467-025-63536-6</a>.</p>
<p>[28] Dührkop K, Fleischauer M, Ludwig M, et al. SIRIUS 4: a rapid tool for turning tandem mass spectra into metabolite structure information. Nature Methods, 2019, 16: 299–302. DOI: <a href="https://doi.org/10.1038/s41592-019-0344-8">10.1038/s41592-019-0344-8</a>.</p>
<p>[29] Dührkop K, Nothias L F, Fleischauer M, et al. Systematic classification of unknown metabolites using high-resolution fragmentation mass spectra. Nature Biotechnology, 2021, 39: 462–471. DOI: <a href="https://doi.org/10.1038/s41587-020-0740-8">10.1038/s41587-020-0740-8</a>.</p>
<p>[30] Stravs M A, Dührkop K, Böcker S. MSNovelist: de novo structure generation from mass spectra. Nature Methods, 2022, 19: 865–870. DOI: <a href="https://doi.org/10.1038/s41592-022-01486-3">10.1038/s41592-022-01486-3</a>.</p>
<p>[31] Bright Giant GmbH. SIRIUS 6 documentation. https://v6.docs.sirius-ms.io/ (accessed 2026-12-01).</p>
<p>[32] Goldman S, Wohlwend J, Stražar M, et al. Annotating metabolite mass spectra with domain-inspired chemical formula transformers. Nature Machine Intelligence, 2023, 5: 965–979. DOI: <a href="https://doi.org/10.1038/s42256-023-00708-3">10.1038/s42256-023-00708-3</a>.</p>
<p>[33] Bohde M, Manjrekar M, Wang R, et al. DiffMS: diffusion generation of molecules conditioned on mass spectra. arXiv:2502.09571, 2025.</p>
<p>[34] Bushuiev R, Bushuiev A, de Jonge N, et al. MassSpecGym: a benchmark for the discovery and identification of molecules. Advances in Neural Information Processing Systems, 2024, 37: 110010–110027. DOI: <a href="https://doi.org/10.52202/079017-3491">10.52202/079017-3491</a>.</p>
<p>[35] Kalia A, Zhou C Y, Krishnan D, et al. JESTR: joint embedding space technique for ranking candidate molecules for the annotation of untargeted metabolomics data. Bioinformatics, 2025, 41: btaf354. DOI: <a href="https://doi.org/10.1093/bioinformatics/btaf354">10.1093/bioinformatics/btaf354</a>.</p>
<p>[36] Zhang Y, Ding K, Wu Y, et al. Breaking the modality barrier: generative modeling for accurate molecule retrieval from mass spectra. arXiv:2511.06259, 2025.</p>
<p>[37] Metz T O, Chang C H, Gautam V, et al. Introducing identification probability for automated and transferable assessment of metabolite identification confidence in metabolomics and related studies. Analytical Chemistry, 2025, 97: 1–11. DOI: <a href="https://doi.org/10.1021/acs.analchem.4c04060">10.1021/acs.analchem.4c04060</a>.</p>
<p>[38] Scheubert K, Hufsky F, Petras D, et al. Significance estimation for large scale metabolomics annotations by spectral matching. Nature Communications, 2017, 8: 1494. DOI: <a href="https://doi.org/10.1038/s41467-017-01318-5">10.1038/s41467-017-01318-5</a>.</p>
<p>[39] Matsuda F. Data processing of product ion spectra: methods to control false discovery rate in compound search results for untargeted metabolomics. Mass Spectrometry, 2024, 13: A0155. DOI: <a href="https://doi.org/10.5702/massspectrometry.A0155">10.5702/massspectrometry.A0155</a>.</p>
<p>[40] An S, Lu M, Wang R, et al. Ion entropy and accurate entropy-based FDR estimation in metabolomics. Briefings in Bioinformatics, 2024, 25: bbae056. DOI: <a href="https://doi.org/10.1093/bib/bbae056">10.1093/bib/bbae056</a>.</p>
<p>[41] Hoffmann N, Rein J, Sachsenberg T, et al. mzTab-M: a data standard for sharing quantitative results in mass spectrometry metabolomics. Analytical Chemistry, 2019, 91: 3302–3310. DOI: <a href="https://doi.org/10.1021/acs.analchem.8b04310">10.1021/acs.analchem.8b04310</a>.</p>
<p>[42] Haug K, Cochrane K, Nainala V C, et al. MetaboLights: a resource evolving in response to the needs of its scientific community. Nucleic Acids Research, 2020, 48: D440–D444. DOI: <a href="https://doi.org/10.1093/nar/gkz1019">10.1093/nar/gkz1019</a>.</p>
<p>[43] de Jonge N F, Mildau K, Meijer D, et al. Good practices and recommendations for using and benchmarking computational metabolomics metabolite annotation tools. Metabolomics, 2022, 18: 103. DOI: <a href="https://doi.org/10.1007/s11306-022-01963-y">10.1007/s11306-022-01963-y</a>.</p>
</div>
