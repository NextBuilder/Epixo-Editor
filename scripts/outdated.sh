#!/usr/bin/env bash
# Lists known security problems and newer versions of the website's packages and the GitHub actions.
# It changes nothing. It ends with an error when a package has a known security problem.
set -uo pipefail
cd "$(dirname "$0")/.."
status=0

echo "## Security problems"
echo '```'
npm --prefix apps/web audit || status=1
echo '```'

echo "## Newer packages"
echo '```'
list=$(npm --prefix apps/web outdated)
echo "${list:-Everything is up to date.}"
echo '```'

echo "## Newer GitHub actions"
echo '```'
found=
while read -r name version; do
  repo=$(cut -d/ -f1,2 <<< "$name")
  latest=$(git ls-remote --tags --refs "https://github.com/$repo" | grep -oE 'refs/tags/v[0-9]+\.[0-9]+\.[0-9]+$' | cut -d/ -f3 | sort -V | tail -1)
  if [ -z "$latest" ]; then echo "$repo: could not be read"; found=1
  elif [ "$latest" != "$version" ]; then echo "$repo: $version, newest is $latest"; found=1; fi
done < <(grep -rhoE 'uses: [^@ ]+@[0-9a-f]+ # v[0-9.]+' .github/workflows | sed -E 's/uses: ([^@]+)@[0-9a-f]+ # /\1 /' | sort -u)
[ -n "$found" ] || echo "Everything is up to date."
echo '```'
exit $status
