# 日本書紀 — GitHub Pages 部署包

1. 在 GitHub 创建 Public 仓库，建议名称 nihon-shoki；勾选 Add README。
2. 解压本文件。进入解压文件夹，选中其中全部内容（包括 assets 文件夹），拖入仓库 Add file → Upload files。
3. 仓库根目录必须直接显示 index.html 和 assets，不能多套一层 nihon-shoki-github-pages 或 dist 文件夹。
4. 提交到 main。Settings → Pages → Source: Deploy from a branch → Branch: main → Folder: /(root) → Save。
5. 等待部署完成，点击 Pages 页面显示的 Visit site。分享这个游戏网址，不是仓库代码页的网址。

本包可直接作为静态网站部署，无需 npm、服务器或数据库。请保留 .nojekyll 文件。
后续更新：重新上传对应网页文件并提交；GitHub Pages 会重新发布。ChatGPT Sites 上的后续改动不会自动同步到你的 GitHub 仓库。
