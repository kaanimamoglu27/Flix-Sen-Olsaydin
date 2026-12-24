#!/usr/bin/env bash
# Test only: puts a job's folder on the branch guncelleme-indirme-sonuc (jobs run side by side, so it retries)
N=$1; SRC=$2; U="https://x-access-token:$GH_TOKEN@github.com/$GITHUB_REPOSITORY.git"; B=guncelleme-indirme-sonuc
for i in 1 2 3 4 5 6; do
  D=$(mktemp -d); git clone -q --depth 1 -b $B "$U" "$D" 2>/dev/null || { git init -q -b $B "$D"; }
  rm -rf "$D/$N"; mkdir -p "$D/$N"; cp -R "$SRC"/. "$D/$N/"; echo "$GITHUB_RUN_ID $GITHUB_SHA" > "$D/$N/run.txt"; cd "$D"; git add -A
  git -c user.name=ci -c user.email=ci@example.com commit -qm "$N $GITHUB_RUN_ID"; git push -q "$U" HEAD:$B && exit 0; cd /; sleep $((RANDOM % 9 + 2))
done; exit 1
