# Bit Trail · 位来源追踪

下载并解压完整仓库后，用浏览器在本地打开[新版工作区](studio/index.html)。翻转 lo 的第 7 位，观察输出变化。也可打开[原版界面](index.html)或在本地查看[架构图](studio/architecture.html)。

[English](README.md)

![bit-trail in the browser](docs/preview.jpg)

复核串口拼包、寄存器掩码和字节序。点一个输出位，反查它来自哪个输入。被标亮的 0 仍然有意义，翻转来源位也会改变它。

## 使用

直接打开 `index.html`，默认选中 lo 的第 7 位。点「高字节」会把它移到第 15 位，再被低八位掩码消除。切换「复制与交换」可观察同一位有多个去向。点击派生位即可反查输入。切换显示方向只影响排版，最低位始终编号 0。

可编辑表达式或导入 [flag.bits](examples/flag.bits)。每行一次赋值，变量名唯一，支持行尾分号和 // 注释。常量输入须带 uint8_t、uint16_t、uint32_t 或 uint64_t 类型，接受十进制、0b 和 0x。计算结果自动继承位宽，拼接时相加。每行可选以下单个操作。

- `concat(hi, lo)` 将 hi 放到高位。
- `bswap(word)` 颠倒字节顺序。
- `word & 0xFF` 等常量掩码，可使用 &、|、^。
- `word >> 7` 等常量逻辑移位，支持 <<、>>。

点击「逐行计算」应用。无效草稿不会替换现有轨迹。可保存 .bits、包含来源和选中位的 JSON，或生成完整 C99 验算程序。

## 软件适配与验证

安装有 Node 20+ 时，在本目录运行 `node cli.js examples/flag.bits lo:7` 输出逐行 JSON，改用 `node cli.js examples/flag.bits --c` 输出 C。网页也可以直接下载 verify.c，用 C99 兼容工具链编译。默认样例末行应为 0x0001，[反向样例](examples/swapped.bits)为 0x0000。

用 VS Code 打开本目录，将[任务配置示例](examples/vscode-tasks.json)合并到工作区 .vscode/tasks.json。打开已保存的 .bits 文件，执行「运行任务」里的 Trace input bit，输入 lo:7。其他编辑器也可直接调用 CLI。

`core.js` 使用 BigInt 和按低位在前排列的来源数组，强制常量没有来源。直接操作数中存在选中位、结果中消失时才打叉。`app.js` 组织按字节分组的视图，`ui.js` 处理文件。运行 `node --test` 可检验单比特翻转、复制、交换、移位、掩码、64 位精度和不支持的操作。

## 局限与下一步

不解析完整 C 的控制流、宏、整数提升、符号算术、进位或变量移位。生成程序使用 64 位无符号中间值和显式掩码，验证约定的位语义。最多 64 行赋值，每行结果最多 64 位，文本 12000 字符，网页导入最多 50000 字节。后续可增加编辑器选区读取、位域名称和跨行连线。
