#!/bin/bash

echo "启动特斯拉Model 3加速踏板监控工具..."

# 检查是否安装了Python
if command -v python3 &> /dev/null; then
    echo "使用Python3启动本地服务器..."
    python3 -m http.server 8080
elif command -v python &> /dev/null; then
    echo "使用Python启动本地服务器..."
    python -m http.server 8080
else
    echo "未找到Python，请直接在浏览器中打开 index.html 文件"
    echo "文件位置: $(pwd)/index.html"
fi