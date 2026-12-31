set -e
S=/mnt/project-files/breakisle; R=/home/claude/breakisle; cd $R
rm -rf audio; cp -r $S/dist-pwa/. .  # 聲音成品在 audio/，原始碼要用時放回 assets/audio/
rm -rf src tools design assets; cp -r $S/src $S/tools $S/design .; mkdir assets; cp $S/assets/sf-*.ttf assets/
mkdir -p .github/workflows; cp tools/github/design.yml .github/workflows/design.yml; cp tools/github/pull_request_template.md .github/; rm -rf tools/github
cp $S/README.md src/README.md
printf 'node_modules/\ndist/\ndist-pwa/\npackage-lock.json\npackage.json\n*.zip\n__pycache__/\n' > .gitignore
rm -f tools/bench/results/*.gz  # 量測的大檔只留在專案檔案裡
rm -f tools/*.whl  # 別的工作放進來的安裝檔，不屬於遊戲
git add -A; git status --short | awk '{print $1}' | sort | uniq -c; du -sh --exclude=.git .
