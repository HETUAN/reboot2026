可以。基于你这个场景，我建议先做一版 **“能稳定出结构化 JSON 的 MVP”**，路线是：

**模型：Qwen2.5-VL 3B**
**运行框架：Ollama**
**调用方式：Vision + Structured Outputs(JSON Schema)**

原因很直接：Qwen2.5-VL 官方模型卡明确强调它适合文档、表单、表格的结构化提取，并支持稳定 JSON 输出；Ollama 官方也原生支持视觉输入和 JSON Schema 约束输出。对“体检报告抽取成固定 JSON”这种任务，这条路最省事。([Hugging Face][1])

---

## 你应该怎么选机器

**首选部署机：Mac mini M4 16GB**。
Qwen2.5-VL 3B 本身就被官方描述为 edge AI 方案，3B 对 16GB 机器更友好，做单张报告或中小批量抽取更稳。你的 Windows 3060 6GB 也能跑，但 6GB 显存对视觉模型余量更小，后续一旦你想提高分辨率、并发或切 7B，会更容易碰到瓶颈。([Ollama][2])

**Windows 机更适合当第二套环境**，比如做接口服务、批处理验证，或者以后换更强卡后升到更大模型。当前 6GB 显存不算宽裕，所以我不建议它作为你这类文档视觉抽取的唯一生产环境。这个判断是我基于你给出的硬件做的工程建议。([Ollama][2])

---

# 一、推荐的 JSON 结构

先别追求“所有字段一次到位”，先把高价值字段定死。建议第一版用这个：

```json
{
  "patient_info": {
    "name": "",
    "gender": "",
    "age": null,
    "birth_date": "",
    "exam_date": "",
    "report_id": "",
    "hospital_name": ""
  },
  "report_items": [
    {
      "category": "",
      "item_name": "",
      "result_text": "",
      "result_value": "",
      "unit": "",
      "reference_range": "",
      "flag": "",
      "conclusion": ""
    }
  ],
  "summary": {
    "overall_conclusion": "",
    "abnormal_count": 0,
    "abnormal_items": []
  },
  "meta": {
    "source_pages": 0,
    "ocr_uncertain_fields": []
  }
}
```

这个结构适合体检报告，因为它把“用户信息”“指标明细”“总结”“不确定字段”分开了，后续好做校验、落库和人工复核。

---

# 二、建议的抽取规则

给模型的规则不要太长，重点写死这几条：

1. 只提取报告里明确出现的信息，不要猜。
2. 没看到就返回空字符串、`null` 或空数组。
3. `result_value` 只放值，单位放到 `unit`。
4. `flag` 只允许：`high`、`low`、`positive`、`negative`、`abnormal`、`normal`、`unknown`。
5. 参考范围按原文保留，不要自己改写。
6. 总结字段只根据报告原文结论生成，不做医学诊断。

这能显著减少“模型自作主张”。

---

# 三、可直接用的 Prompt 模板

## system prompt

```text
你是一个体检报告结构化抽取助手。
你的任务是从体检报告图片中提取用户信息、检查结果、体检指标，并严格按照给定 JSON Schema 返回。
规则：
1. 只抽取图片中明确可见的信息，不允许猜测。
2. 缺失字段返回空字符串、null 或空数组。
3. 不要输出 JSON 之外的任何文字。
4. result_value 仅保留结果值，不带单位。
5. unit 单独填写。
6. reference_range 按原文保留。
7. flag 只能是 high / low / positive / negative / abnormal / normal / unknown。
8. 如果字段识别不确定，把字段名写入 meta.ocr_uncertain_fields。
9. 不要做医疗建议，不要补充诊断。
```

## user prompt

```text
请识别这份体检报告，并按给定 schema 输出。
重点提取：
- patient_info
- report_items
- summary
- meta

对于表格中的每一行指标：
- category = 所属检查类别
- item_name = 指标名称
- result_text = 原始结果文本
- result_value = 纯数值或纯结果
- unit = 单位
- reference_range = 参考范围
- flag = 异常标记
- conclusion = 该项或该分组对应结论
```

---

# 四、从 0 开始部署本地模型：操作文档

下面我按 **Mac mini M4** 为主写，Windows 也给对应步骤。

## 方案总览

你要安装的是：

* **Ollama**：本地模型运行器。官方支持 macOS / Windows。([Ollama 文档][3])
* **Qwen2.5-VL**：视觉语言模型，Ollama 库里可直接拉取。([Ollama][2])
* **Python**：写一个本地脚本，把图片传给模型，并要求返回固定 JSON。Ollama 官方提供 Vision 和 Structured Outputs API。([Ollama 文档][4])

---

## A. Mac mini M4 部署步骤

### 第 1 步：安装 Ollama

打开 Ollama 官方下载页，安装 macOS 版本。Ollama 官方文档把 macOS 列为支持平台。([Ollama 文档][3])

安装后在终端验证：

```bash
ollama --version
```

如果能看到版本号，说明安装成功。

---

### 第 2 步：拉取模型

```bash
ollama pull qwen2.5vl:3b
```

Ollama 官方模型库中提供 `qwen2.5vl`。([Ollama][2])

拉完后测试：

```bash
ollama run qwen2.5vl:3b
```

进入交互界面后，输入一句话，比如：

```text
你好，请回复 ok
```

如果能回复，说明模型可用。

---

### 第 3 步：安装 Python

Mac 上建议装 Python 3.11 或更新版本。然后安装依赖：

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install ollama pydantic
```

Ollama 官方文档提供 Python 库。([Ollama 文档][3])

---

### 第 4 步：准备测试图片

把体检报告图片放到一个目录，比如：

```bash
~/health_reports/sample1.png
```

建议第一轮用：

* 清晰扫描件
* 单页
* 没有太重阴影
* 分辨率足够看清数字和表格

这不是官方限制，是为了提高 OCR 成功率。

---

### 第 5 步：编写抽取脚本

保存为 `extract_report.py`：

```python
from pydantic import BaseModel
from typing import List, Optional
from ollama import chat

class PatientInfo(BaseModel):
    name: str = ""
    gender: str = ""
    age: Optional[int] = None
    birth_date: str = ""
    exam_date: str = ""
    report_id: str = ""
    hospital_name: str = ""

class ReportItem(BaseModel):
    category: str = ""
    item_name: str = ""
    result_text: str = ""
    result_value: str = ""
    unit: str = ""
    reference_range: str = ""
    flag: str = "unknown"
    conclusion: str = ""

class Summary(BaseModel):
    overall_conclusion: str = ""
    abnormal_count: int = 0
    abnormal_items: List[str] = []

class Meta(BaseModel):
    source_pages: int = 1
    ocr_uncertain_fields: List[str] = []

class HealthReport(BaseModel):
    patient_info: PatientInfo
    report_items: List[ReportItem]
    summary: Summary
    meta: Meta

SYSTEM_PROMPT = """
你是一个体检报告结构化抽取助手。
你的任务是从体检报告图片中提取用户信息、检查结果、体检指标，并严格按照给定 JSON Schema 返回。
规则：
1. 只抽取图片中明确可见的信息，不允许猜测。
2. 缺失字段返回空字符串、null 或空数组。
3. 不要输出 JSON 之外的任何文字。
4. result_value 仅保留结果值，不带单位。
5. unit 单独填写。
6. reference_range 按原文保留。
7. flag 只能是 high / low / positive / negative / abnormal / normal / unknown。
8. 如果字段识别不确定，把字段名写入 meta.ocr_uncertain_fields。
9. 不要做医疗建议，不要补充诊断。
"""

def extract(image_path: str):
    response = chat(
        model="qwen2.5vl:3b",
        format=HealthReport.model_json_schema(),
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": "请识别这份体检报告，并按 schema 输出。",
                "images": [image_path],
            },
        ],
        options={"temperature": 0}
    )
    print(response.message.content)

if __name__ == "__main__":
    extract("/Users/yourname/health_reports/sample1.png")
```

Ollama 的 Structured Outputs 文档说明可以直接传 JSON Schema；Vision 文档说明图片可以和文本一起发送。([Ollama 文档][5])

运行：

```bash
python extract_report.py
```

---

### 第 6 步：校验输出

第一轮你重点看这几件事：

* 用户姓名、性别、日期是否识别正确
* 指标名与结果是否错列
* 单位是否被混进数值
* 参考范围有没有漏
* 异常标志是否稳定

只要这 5 个稳定了，后面批量化就容易很多。

---

## B. Windows 3060 6GB 部署步骤

### 第 1 步：安装 Ollama

到 Ollama 官方下载 Windows 版本并安装。官方支持 Windows。([Ollama 文档][3])

PowerShell 验证：

```powershell
ollama --version
```

---

### 第 2 步：拉取模型

```powershell
ollama pull qwen2.5vl:3b
```

---

### 第 3 步：安装 Python 和依赖

```powershell
py -m venv .venv
.venv\Scripts\activate
pip install ollama pydantic
```

---

### 第 4 步：运行同一份脚本

把图片路径改成 Windows 路径，例如：

```python
extract(r"D:\health_reports\sample1.png")
```

然后：

```powershell
python extract_report.py
```

---

# 五、推荐的目录结构

```text
health-report-parser/
├── .venv/
├── extract_report.py
├── schemas/
│   └── health_report_schema.json
├── input/
│   ├── sample1.png
│   └── sample2.jpg
└── output/
    ├── sample1.json
    └── sample2.json
```

后面你可以把脚本改成“读 input 目录，批量输出到 output 目录”。

---

# 六、生产化前必须加的两层保护

## 1. JSON 二次校验

模型会尽量按 schema 输出，但你仍然应该在程序里做字段校验，比如：

* `age` 必须是整数或 null
* `exam_date` 必须符合日期格式
* `flag` 必须在枚举里
* `result_value` 不该带单位

Ollama 的 structured outputs 会提高格式稳定性，但不等于业务逻辑 100% 正确。([Ollama 文档][5])

## 2. 人工复核机制

体检报告属于医疗相关文档，哪怕只是做信息抽取，也建议把以下字段放入复核清单：

* 姓名
* 报告编号
* 日期
* 异常项
* 数值超高/超低的指标

这是工程上的稳妥做法，不是模型能力限制本身。

---

# 七、什么时候该升级方案

如果你上线后出现下面问题，再升级：

**问题 1：表格经常错行**
先试更清晰的输入，再考虑换更大模型。

**问题 2：公式、特殊符号、箭头、上下标经常错**
这时可以改成“两阶段”：

* 第一步：专项 OCR
* 第二步：文本模型整理成 JSON

**问题 3：多页 PDF 很多**
下一步可以做“PDF 转图片 → 逐页抽取 → 合并 JSON”。

---

# 八、最小可行版本建议

你现在最值得做的是这三件事：

1. 先拿 **20 份真实体检报告** 做测试集。
2. 用上面的脚本跑一遍。
3. 统计四类错误：漏字段、错值、错单位、错异常标记。

这样你很快就能知道 `Qwen2.5-VL 3B` 是否够用，而不是靠感觉判断。

---

# 九、最终建议

你的当前最佳起步方案是：

**Mac mini M4 16GB + Ollama + Qwen2.5-VL 3B + JSON Schema 约束输出**

这条链路和你的目标最匹配：

* 本地部署简单([Ollama 文档][3])
* 模型支持视觉文档与结构化抽取([Hugging Face][1])
* API 支持图片输入与 JSON Schema 输出([Ollama 文档][4])

你要的话，我下一条可以直接继续给你一份 **“批量处理整目录图片并输出 JSON 文件”的完整 Python 脚本**。

[1]: https://huggingface.co/Qwen/Qwen2.5-VL-3B-Instruct?utm_source=chatgpt.com "Qwen/Qwen2.5-VL-3B-Instruct · Hugging Face"
[2]: https://ollama.com/library/qwen2.5vl?utm_source=chatgpt.com "qwen2.5vl - ollama.com"
[3]: https://docs.ollama.com/?utm_source=chatgpt.com "Ollama's documentation - Ollama"
[4]: https://docs.ollama.com/capabilities/vision?utm_source=chatgpt.com "Vision - Ollama"
[5]: https://docs.ollama.com/capabilities/structured-outputs?utm_source=chatgpt.com "Structured Outputs - Ollama"
