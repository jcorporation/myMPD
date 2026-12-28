#!/bin/sh
#
#SPDX-License-Identifier: GPL-3.0-or-later
#myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
#https://github.com/jcorporation/mympd

#exit on error
set -e

#exit on undefined variable
set -u

#print out commands
[ -z "${DEBUG+x}" ] || set -x

#get action
if [ -z "${1+x}" ]
then
  ACTION=""
else
  ACTION="$1"
fi

#colorful warnings and errors
echo_error() {
  printf "\e[0;31mERROR: "
  #shellcheck disable=SC2068
  echo $@
  printf "\e[m"
}

echo_warn() {
  printf "\e[1;33mWARN: "
  #shellcheck disable=SC2068
  echo $@
  printf "\e[m"
}

#save script path and change to it
STARTPATH=$(dirname "$(realpath "$0")")
cd "$STARTPATH" || exit 1

#set umask
umask 0022

#get myMPD version
VERSION=$(grep "  VERSION" CMakeLists.txt | sed 's/  VERSION //')
COPYRIGHT="myMPD ${VERSION} | (c) 2018-2026 Juergen Mang <mail@juergenmang.de> | SPDX-License-Identifier: GPL-3.0-or-later | https://github.com/jcorporation/mympd"

# Minify JavaScript not for devel
if [ -z "${MYMPD_MINIFY_JS+x}" ]
then
  MYMPD_MINIFY_JS="1"
  if [ -f .git/HEAD ] && grep -q "devel" .git/HEAD
  then
    MYMPD_MINIFY_JS="0"
  fi
fi

#check for command
check_cmd() {
  for DEPENDENCY in "$@"
  do
    if ! check_cmd_silent "$@"
    then
      echo_error "${DEPENDENCY} not found"
      return 1
    fi
  done
  return 0
}

check_cmd_silent() {
  for DEPENDENCY in "$@"
  do
    if ! command -v "${DEPENDENCY}" > /dev/null
    then
      return 1
    fi
  done
  return 0
}

if [ "$ACTION" != "installdeps" ] && [ "$ACTION" != "" ]
then
  check_cmd gzip perl
  ZIP="gzip -n -f -v -9"
  ZIPCAT="gzip -n -v -9 -c"
fi

setversion() {
  TS=$(stat -c%Y CMakeLists.txt)
  export LC_TIME="en_GB.UTF-8"
  DATE_F1=$(date --date=@"${TS}" +"%a %b %d %Y")
  DATE_F2=$(date --date=@"${TS}" +"%a, %d %b %Y %H:%m:%S %z")
  DATE_F3=$(date --date=@"${TS}" +"%d %b %Y")
  echo "Setting version to ${VERSION} and date to ${DATE_F2}"

  for F in contrib/packaging/alpine/APKBUILD contrib/packaging/arch/PKGBUILD \
      contrib/packaging/rpm/mympd.spec contrib/packaging/debian/changelog \
      contrib/packaging/openwrt/Makefile contrib/man/mympd.1 contrib/man/mympd-config.1 \
      contrib/packaging/freebsd/multimedia/mympd/Makefile
  do
    echo "$F"
    sed -e "s/__VERSION__/${VERSION}/g" -e "s/__DATE_F1__/$DATE_F1/g" -e "s/__DATE_F2__/$DATE_F2/g" \
        -e "s/__DATE_F3__/$DATE_F3/g" "$F.in" > "$F"
  done

  #gentoo ebuild must be moved only
  if [ ! -f "contrib/packaging/gentoo/media-sound/mympd/mympd-${VERSION}.ebuild" ]
  then
    mv -f contrib/packaging/gentoo/media-sound/mympd/mympd-*.ebuild \
      "contrib/packaging/gentoo/media-sound/mympd/mympd-${VERSION}.ebuild"
  fi

  printf "%s" "This documentation is for myMPD version ${VERSION}." > docs/_includes/version

  echo "const myMPDversion = '${VERSION}';" > htdocs/js/version.js
  echo "const myMPDbuild = '';" >> htdocs/js/version.js
}

minify() {
  TYPE="$1"
  SRC="$2"
  DST="$3"

  #We remove only line-breaks, comments, blank lines and trim whitespaces
  echo "Minifying $SRC"
  if [ "$TYPE" = "html" ]
  then
    #shellcheck disable=SC2016
    if ! perl -pe 's/^<!--debug-->.*\n//gm; s/<!--release\s+(.+)-->/$1/g; s/<!--(.+)-->//g; s/^\s*//gm; s/\s*$//gm' "$SRC" > "${DST}.tmp"
    then
      rm -f "${DST}.tmp"
      echo_error "Error minifying $SRC"
      exit 1
    fi
  elif [ "$TYPE" = "js" ]
  then
    #shellcheck disable=SC2016
    if [ "$MYMPD_MINIFY_JS" = "0" ]
    then
      cp "$SRC" "${DST}.tmp"
    else
      if ! perl -pe 's/^\s*//gm; s/^\s*\/?\*.*$//g; s/^\/\/.+$//g; s/^logDebug\(.*$//g; s/\/\*debug\*\/.*$//g; s/\s*$//gm;' "$SRC" > "${DST}.tmp"
      then
        rm -f "${DST}.tmp"
        echo_error "Error minifying $SRC"
        exit 1
      fi
    fi
  elif [ "$TYPE" = "json" ]
  then
    #shellcheck disable=SC2016
    if ! jq -r tostring "$SRC" | tr -d '\n' > "${DST}.tmp"
    then
      rm -f "${DST}.tmp"
      echo_error "Error minifying $SRC"
      exit 1
    fi
  elif [ "$TYPE" = "css" ]
  then
    #shellcheck disable=SC2016
    if ! perl -pe 's/^\s*//gm; s/\s*$//gm; s/: /:/g;' "$SRC" | perl -pe 's/\/\*[^*]+\*\///g;' > "${DST}.tmp"
    then
      rm -f "${DST}.tmp"
      echo_error "Error minifying $SRC"
      exit 1
    fi
  fi

  #successful minified file
  echo "" >> "${DST}.tmp"
  mv "${DST}.tmp" "$DST"
  return 0
}

updatebootstrap() (
  check_cmd npm
  [ -z "${BOOTSTRAP_VERSION+x}" ] && BOOTSTRAP_VERSION="6.0.0-alpha.2"
  [ -z "${SASS_VERSION+x}" ] && SASS_VERSION="2.3.0"
  [ -z "${ESBUILD_VERSION+x}" ] && ESBUILD_VERSION="0.25.5"
  [ -z "${AUTOPREFIXER_VERSION+x}" ] && AUTOPREFIXER_VERSION="10.4.21"
  [ -z "${POSTCSS_VERSION+x}" ] && POSTCSS_VERSION="8.5.3"
  [ -z "${POSTCSS_CLI_VERSION+x}" ] && POSTCSS_CLI_VERSION="11.0.1"

  TMPDIR=$(mktemp -d)
  trap 'rm -rf "$TMPDIR"' EXIT
  echo "Installing Bootstrap ${BOOTSTRAP_VERSION} and asset build tools"
  npm install --prefix "$TMPDIR" --no-save --no-package-lock --no-audit --no-fund \
    "bootstrap@${BOOTSTRAP_VERSION}" "sass@${SASS_VERSION}" "esbuild@${ESBUILD_VERSION}" \
    "autoprefixer@${AUTOPREFIXER_VERSION}" "postcss@${POSTCSS_VERSION}" "postcss-cli@${POSTCSS_CLI_VERSION}"

  install -d "$STARTPATH/dist/bootstrap/css" "$STARTPATH/dist/bootstrap/js"
  echo "Compiling selected Bootstrap Sass components"
  "$TMPDIR/node_modules/.bin/sass" --no-source-map --style expanded \
    --load-path="$TMPDIR/node_modules" "$STARTPATH/dist/bootstrap/bootstrap.scss" \
    "$TMPDIR/bootstrap.css"
  "$TMPDIR/node_modules/.bin/sass" --no-source-map --style compressed \
    --load-path="$TMPDIR/node_modules" "$STARTPATH/dist/bootstrap/bootstrap.scss" \
    "$TMPDIR/bootstrap.min.css"
  NODE_PATH="$TMPDIR/node_modules" "$TMPDIR/node_modules/.bin/postcss" \
    --config "$STARTPATH/dist/bootstrap/postcss.config.cjs" --replace \
    "$TMPDIR/bootstrap.css" \
    "$TMPDIR/bootstrap.min.css"
  cp "$TMPDIR/bootstrap.css" "$STARTPATH/dist/bootstrap/css/bootstrap.css"
  cp "$TMPDIR/bootstrap.min.css" "$STARTPATH/dist/bootstrap/css/bootstrap.min.css"

  echo "Bundling selected Bootstrap JavaScript components"
  cp "$STARTPATH/dist/bootstrap/bootstrap.js" "$TMPDIR/bootstrap-entry.js"
  "$TMPDIR/node_modules/.bin/esbuild" "$TMPDIR/bootstrap-entry.js" --bundle --format=iife \
    --global-name=MympdBootstrap --platform=browser --target=es2020 \
    --outfile="$STARTPATH/dist/bootstrap/js/bootstrap.bundle.js"
  "$TMPDIR/node_modules/.bin/esbuild" "$TMPDIR/bootstrap-entry.js" --bundle --format=iife \
    --global-name=MympdBootstrap --platform=browser --target=es2020 \
    --minify-syntax --minify-whitespace --outfile="$STARTPATH/dist/bootstrap/js/bootstrap.bundle.min.js"
  cp "$TMPDIR/node_modules/bootstrap/LICENSE" "$STARTPATH/dist/bootstrap/LICENSE.txt"
)

updatebootstrapicons() (
  check_cmd npm tar
  [ -z "${BOOTSTRAP_ICONS_VERSION+x}" ] && BOOTSTRAP_ICONS_VERSION="1.13.2"

  TMPDIR=$(mktemp -d)
  trap 'rm -rf "$TMPDIR"' EXIT HUP INT TERM
  echo "Downloading Bootstrap Icons ${BOOTSTRAP_ICONS_VERSION}"
  npm pack --silent "bootstrap-icons@${BOOTSTRAP_ICONS_VERSION}" --pack-destination "$TMPDIR" > /dev/null
  tar -xzf "$TMPDIR"/bootstrap-icons-*.tgz -C "$TMPDIR"

  install -d "$STARTPATH/dist/bootstrap-icons"
  sed -E 's|url\("fonts/bootstrap-icons\.woff2[^"]*"\) format\("woff2"\),url\("fonts/bootstrap-icons\.woff[^"]*"\) format\("woff"\)|url("../assets/bootstrap-icons.woff2") format("woff2")|g' \
    "$TMPDIR/package/font/bootstrap-icons.min.css" > "$STARTPATH/dist/bootstrap-icons/bootstrap-icons.min.css"
  cp "$TMPDIR/package/font/fonts/bootstrap-icons.woff2" "$STARTPATH/dist/bootstrap-icons/bootstrap-icons.woff2"
  cp "$TMPDIR/package/LICENSE" "$STARTPATH/dist/bootstrap-icons/LICENSE.txt"
)

assemblehtml() (
  OUTPUT="$1"
  TEMP_OUTPUT="${OUTPUT}.tmp"
  if ! perl -0777 -e '
    use strict;
    use warnings;
    my $root = shift @ARGV;
    my $html = do { local $/; <STDIN> };
    my %include_stack;
    my $expand_includes;
    $expand_includes = sub {
      my ($content) = @_;
      $content =~ s{<!--\s*\@include:\s*(parts/(?:views|modals|shared)/[\w-]+\.html\.inc)\s*-->}{
        my $relative = $1;
        my $path = "$root/$relative";
        die "Circular HTML include $relative\n" if $include_stack{$relative};
        open my $part, "<", $path or die "Cannot open HTML partial $path: $!";
        local $/;
        my $included = <$part>;
        $include_stack{$relative} = 1;
        my $expanded = $expand_includes->($included);
        delete $include_stack{$relative};
        $expanded;
      }gex;
      die "Unresolved HTML include marker\n" if $content =~ /<!--\s*\@include:/;
      return $content;
    };
    print $expand_includes->($html);
  ' "$STARTPATH/htdocs" < "$STARTPATH/htdocs/index.html.in" > "$TEMP_OUTPUT"
  then
    rm -f "$TEMP_OUTPUT"
    return 1
  fi
  mv "$TEMP_OUTPUT" "$OUTPUT"
)

createassets() {
  check_cmd jq

  [ -z "${MYMPD_BUILDDIR+x}" ] && MYMPD_BUILDDIR="release"

  echo "Creating assets in $MYMPD_BUILDDIR"
  #Recreate asset directories
  rm -fr "$MYMPD_BUILDDIR/htdocs"
  install -d "$MYMPD_BUILDDIR/htdocs/js"
  install -d "$MYMPD_BUILDDIR/htdocs/css"
  install -d "$MYMPD_BUILDDIR/htdocs/assets/i18n"
  assemblehtml "$MYMPD_BUILDDIR/index.html"

  #Create translation phrases file
  check_phrases
  createi18n 2>/dev/null
  minify js "$MYMPD_BUILDDIR/htdocs/js/i18n.js" "$MYMPD_BUILDDIR/htdocs/js/i18n.min.js"

  #Create defines
  create_js_defines

  JSSRCFILES=""

  echo "Creating version file"
  if [ -d "$STARTPATH/.git" ]
  then
    BUILD=$(git log --format="%H" -n 1)
    echo "const myMPDversion = '${VERSION}';" > "$MYMPD_BUILDDIR/htdocs/js/version.js"
    echo "const myMPDbuild = '$BUILD';" >> "$MYMPD_BUILDDIR/htdocs/js/version.js"
    JSSRCFILES="$JSSRCFILES $MYMPD_BUILDDIR/htdocs/js/version.js"
  else
    JSSRCFILES="$JSSRCFILES htdocs/js/version.js"
  fi

  echo "Minifying javascript"
  #shellcheck disable=SC2013
  for F in $(perl -0777 -ne 'while (/<!--debug-->\s*<script[^>]*\bsrc="([^"]+)"/g) { print "$1\n"; }' "$MYMPD_BUILDDIR/index.html")
  do
    [ "$F" = "js/bootstrap.js" ] && continue
    [ "$F" = "js/i18n.js" ] && continue
    [ "$F" = "js/version.js" ] && continue
    if [ "$F" = "js/defines.js" ]
    then
      SRCFILE="$MYMPD_BUILDDIR/htdocs/$F"
    else
      SRCFILE="htdocs/$F"
    fi
    JSSRCFILES="$JSSRCFILES $SRCFILE"
    if [ -n "$(tail -c 1 "$SRCFILE")" ]
    then
      echo_error "$F don't end with newline character"
      exit 1
    fi
  done
  echo "Creating mympd.js"
  #shellcheck disable=SC2086
  #shellcheck disable=SC2002
  cat $JSSRCFILES | grep -v "\"use strict\";" > "$MYMPD_BUILDDIR/htdocs/js/mympd.js"
  minify js "$MYMPD_BUILDDIR/htdocs/sw.js" "$MYMPD_BUILDDIR/htdocs/sw.min.js"
  minify js "$MYMPD_BUILDDIR/htdocs/js/mympd.js" "$MYMPD_BUILDDIR/htdocs/js/mympd.min.js"

  echo "Combining and compressing javascript"
  echo "//${COPYRIGHT}" > "$MYMPD_BUILDDIR/htdocs/js/copyright.min.js"
  if [ "$MYMPD_MINIFY_JS" = "0" ]
  then
    BOOTSTRAP_BUNDLE="dist/bootstrap/js/bootstrap.bundle.js"
  else
    BOOTSTRAP_BUNDLE="dist/bootstrap/js/bootstrap.bundle.min.js"
  fi
  cp "$BOOTSTRAP_BUNDLE" "$MYMPD_BUILDDIR/htdocs/js/bootstrap.js"
  JSFILES="$MYMPD_BUILDDIR/htdocs/js/bootstrap.js $MYMPD_BUILDDIR/htdocs/js/*.min.js"
  for F in $JSFILES
  do
    if [ -n "$(tail -c 1 "$F")" ]
    then
      echo_error "$F don't end with newline character"
      exit 1
    fi
  done
  echo "\"use strict\";" > "$MYMPD_BUILDDIR/htdocs/js/combined.js"
  #shellcheck disable=SC2086
  #shellcheck disable=SC2002
  cat $JSFILES >> "$MYMPD_BUILDDIR/htdocs/js/combined.js"
  $ZIP "$MYMPD_BUILDDIR/htdocs/js/combined.js"

  #serviceworker
  $ZIPCAT "$MYMPD_BUILDDIR/htdocs/sw.min.js" > "$MYMPD_BUILDDIR/htdocs/sw.js.gz"

  echo "Minifying stylesheets"
  for F in htdocs/css/*.css
  do
    [ "$F" = "htdocs/css/bootstrap.css" ] && continue
    [ "$F" = "htdocs/css/bootstrap-icons.min.css" ] && continue
    DST=$(basename "$F" .css)
    minify css "$F" "$MYMPD_BUILDDIR/htdocs/css/${DST}.min.css"
  done

  echo "Combining and compressing stylesheets"
  echo "/* ${COPYRIGHT} */" > "$MYMPD_BUILDDIR/htdocs/css/copyright.min.css"
  CSSFILES="dist/bootstrap/css/bootstrap.min.css dist/bootstrap-icons/bootstrap-icons.min.css $MYMPD_BUILDDIR/htdocs/css/*.min.css"
  #shellcheck disable=SC2086
  cat $CSSFILES > "$MYMPD_BUILDDIR/htdocs/css/combined.css"
  $ZIP "$MYMPD_BUILDDIR/htdocs/css/combined.css"

  echo "Compressing i18n json"
  jq -r "select(.missingPhrases < 100) | keys[]" "$STARTPATH/i18n/json/i18n.json" | grep -v "default" | \
    while read -r CODE
    do
      minify json "$STARTPATH/i18n/json/${CODE}.json" "$MYMPD_BUILDDIR/htdocs/assets/i18n/${CODE}.min.json"
      $ZIPCAT "$MYMPD_BUILDDIR/htdocs/assets/i18n/${CODE}.min.json" > "$MYMPD_BUILDDIR/htdocs/assets/i18n/${CODE}.json.gz"
    done

  echo "Minifying and compressing html"
  minify html "$MYMPD_BUILDDIR/index.html" "$MYMPD_BUILDDIR/htdocs/index.html"
  $ZIPCAT "$MYMPD_BUILDDIR/htdocs/index.html" > "$MYMPD_BUILDDIR/htdocs/index.html.gz"
  rm "$MYMPD_BUILDDIR/index.html"

  echo "Creating other compressed assets"
  ASSETS="htdocs/mympd.webmanifest htdocs/assets/*.svg"
  for ASSET in $ASSETS
  do
    $ZIPCAT "$ASSET" > "$MYMPD_BUILDDIR/${ASSET}.gz"
  done

  echo "Copy images"
  cp -v htdocs/assets/*.png "$MYMPD_BUILDDIR/htdocs/assets/"

  echo "Copy Bootstrap Icons webfont"
  cp -v dist/bootstrap-icons/bootstrap-icons.woff2 "$MYMPD_BUILDDIR/htdocs/assets/"

  echo "Copy schema"
  minify json "$STARTPATH/contrib/openrpc/openrpc.json" "$MYMPD_BUILDDIR/htdocs/assets/openrpc.json"
  $ZIPCAT "$MYMPD_BUILDDIR/htdocs/assets/openrpc.json" > "$MYMPD_BUILDDIR/htdocs/assets/openrpc.json.gz"

  [ -z "${MYMPD_ENABLE_LUA+x}" ] && MYMPD_ENABLE_LUA="ON"
  if [ "${MYMPD_ENABLE_LUA}" = "on" ] || [ "${MYMPD_ENABLE_LUA}" = "ON" ]
  then
    lualibs
  else
    echo "Skip creation of lua libraries"
  fi

  return 0
}

lualibs() {
  [ -z "${MYMPD_BUILDDIR+x}" ] && MYMPD_BUILDDIR="release"
  echo "Copy integrated lua libraries"
  mkdir -p "$MYMPD_BUILDDIR/contrib/lualibs"
  cp -v contrib/lualibs/json.lua "$MYMPD_BUILDDIR/contrib/lualibs/"
  cp -v contrib/lualibs/mympd/00-start.lua "$MYMPD_BUILDDIR/contrib/lualibs/mympd.lua"
  cat contrib/lualibs/mympd/10-mympd.lua >> "$MYMPD_BUILDDIR/contrib/lualibs/mympd.lua"
  cat contrib/lualibs/mympd/20-http.lua >> "$MYMPD_BUILDDIR/contrib/lualibs/mympd.lua"
  cat contrib/lualibs/mympd/30-execute.lua >> "$MYMPD_BUILDDIR/contrib/lualibs/mympd.lua"
  cat contrib/lualibs/mympd/40-mygpiod.lua >> "$MYMPD_BUILDDIR/contrib/lualibs/mympd.lua"
  cat contrib/lualibs/mympd/50-util.lua >> "$MYMPD_BUILDDIR/contrib/lualibs/mympd.lua"
  cat contrib/lualibs/mympd/60-caches.lua >> "$MYMPD_BUILDDIR/contrib/lualibs/mympd.lua"
  cat contrib/lualibs/mympd/70-string.lua >> "$MYMPD_BUILDDIR/contrib/lualibs/mympd.lua"
  cat contrib/lualibs/mympd/80-tmpvar.lua >> "$MYMPD_BUILDDIR/contrib/lualibs/mympd.lua"
  cat contrib/lualibs/mympd/99-end.lua >> "$MYMPD_BUILDDIR/contrib/lualibs/mympd.lua"
  echo "Compiling lua libraries"
  LUAC=$(command -v luac5.4 2> /dev/null || command -v luac 2> /dev/null || true)
  if [ -z "$LUAC" ]
  then
    echo_error "luac not found"
    exit 1
  fi
  if ! $LUAC -s -o "$MYMPD_BUILDDIR/contrib/lualibs/mympd.luac" "$MYMPD_BUILDDIR/contrib/lualibs/mympd.lua"
  then
    exit 1
  fi
  if ! $LUAC -s -o "$MYMPD_BUILDDIR/contrib/lualibs/json.luac" "$MYMPD_BUILDDIR/contrib/lualibs/json.lua"
  then
    exit 1
  fi
}

buildrelease() {
  BUILD_TYPE=$1
  echo "Compiling myMPD v${VERSION}"
  cmake -B release \
    -DCMAKE_INSTALL_PREFIX:PATH=/usr \
    -DCMAKE_BUILD_TYPE="$BUILD_TYPE" \
    .
  cmake --build release
}

addmympduser() {
  echo "Checking status of mympd system user and group"
  if ! getent group mympd > /dev/null
  then
    if check_cmd_silent groupadd
    then
      groupadd -r mympd
    elif check_cmd_silent addgroup
    then
      #alpine
      addgroup -S mympd
    else
      echo_error "Can not add group mympd"
      return 1
    fi
  fi

  if ! getent passwd mympd > /dev/null
  then
    if check_cmd_silent useradd
    then
      useradd -r -g mympd -s /bin/false -d /var/lib/mympd mympd
    elif check_cmd_silent adduser
    then
      #alpine
      adduser -S -D -H -h /var/lib/mympd -s /sbin/nologin -G mympd -g myMPD mympd
    else
      echo_error "Can not add user mympd"
      return 1
    fi
  fi
  return 0
}

installrelease() {
  echo "Installing myMPD"
  [ -z "${DESTDIR+x}" ] && DESTDIR=""
  DESTDIR="$DESTDIR" cmake --install release
  if [ ! -f /usr/lib/systemd/system/mympd.service ] &&
     [ ! -f /usr/systemd/system/mympd.service ]
  then
    addmympduser
  else
    echo "Systemd found skipping mympd user creation"
  fi
  echo "myMPD installed"
}

copyassets() {
  echo "Copy dist assets"
  [ -z "${MYMPD_BUILDDIR+x}" ] && MYMPD_BUILDDIR="debug"

  rm -fr "$MYMPD_BUILDDIR/htdocs"
  install -d "$MYMPD_BUILDDIR/htdocs"
  cp -R "$STARTPATH/htdocs/." "$MYMPD_BUILDDIR/htdocs/"
  cp -v "$STARTPATH/dist/bootstrap/css/bootstrap.css" "$MYMPD_BUILDDIR/htdocs/css/bootstrap.css"
  cp -v "$STARTPATH/dist/bootstrap-icons/bootstrap-icons.min.css" "$MYMPD_BUILDDIR/htdocs/css/bootstrap-icons.min.css"
  cp -v "$STARTPATH/dist/bootstrap-icons/bootstrap-icons.woff2" "$MYMPD_BUILDDIR/htdocs/assets/bootstrap-icons.woff2"
  cp "$STARTPATH/dist/bootstrap/js/bootstrap.bundle.js" "$MYMPD_BUILDDIR/htdocs/js/bootstrap.js"

  lualibs

  #Create defines
  create_js_defines

  #translation files
  check_phrases
  createi18n
  install -d "$MYMPD_BUILDDIR/htdocs/assets/i18n"
  jq -r "select(.missingPhrases < 100) | keys[]" "$STARTPATH/i18n/json/i18n.json" | grep -v "default" | \
    while read -r CODE
    do
      minify json "$STARTPATH/i18n/json/${CODE}.json" "$MYMPD_BUILDDIR/htdocs/assets/i18n/${CODE}.json"
    done
  #OpenRPC schema
  cp -v "${STARTPATH}/contrib/openrpc/openrpc.json" "$MYMPD_BUILDDIR/htdocs/assets/openrpc.json"
  assemblehtml "$MYMPD_BUILDDIR/htdocs/index.html"
  rm -f "$MYMPD_BUILDDIR/htdocs/index.html.in"
  rm -fr "$MYMPD_BUILDDIR/htdocs/parts"
}

builddebug() {
  echo "Compiling myMPD v${VERSION}"
  CMAKE_SANITIZER_OPTIONS=""
  case "$ACTION" in
    asan)  CMAKE_SANITIZER_OPTIONS="-DMYMPD_ENABLE_ASAN=ON" ;;
    tsan)  CMAKE_SANITIZER_OPTIONS="-DMYMPD_ENABLE_TSAN=ON" ;;
    ubsan) CMAKE_SANITIZER_OPTIONS="-DMYMPD_ENABLE_UBSAN=ON" ;;
  esac

  cmake -B debug \
    -DCMAKE_INSTALL_PREFIX:PATH=/usr \
    -DCMAKE_BUILD_TYPE=Debug \
    -DCMAKE_EXPORT_COMPILE_COMMANDS=ON \
    $CMAKE_SANITIZER_OPTIONS \
    .
  VERBOSE=1 cmake --build debug

  echo "Linking compilation database"
  sed -e 's/\\t/ /g' -e 's/-Wformat-truncation=2//g' -e 's/-Wformat-overflow=2//g' -e 's/-Warray-bounds=2/-Warray-bounds/g' \
    -e 's/-Wcast-align=strict/-Wcast-align/g' -e 's/-Wstringop-overflow=4//g' -e 's/-Wuse-after-free=3//g' \
    -e 's/-fsanitize=bounds-strict//g' -e 's/-Wno-stringop-overread//g' -e 's/-fstack-clash-protection//g' \
    debug/compile_commands.json > src/compile_commands.json
}

buildtest() {
  echo "Compiling with unit tests"
  cmake -B debug \
    -DCMAKE_INSTALL_PREFIX:PATH=/usr \
    -DCMAKE_BUILD_TYPE=Debug \
    -DCMAKE_EXPORT_COMPILE_COMMANDS=ON \
    -DMYMPD_ENABLE_ASAN=ON \
    -DMYMPD_BUILD_TESTING=ON \
    .
  VERBOSE=1 cmake --build debug
  echo "Linking compilation database"
  sed -e 's/\\t/ /g' -e 's/-Wformat-truncation=2//g' -e 's/-Wformat-overflow=2//g' -e 's/-Warray-bounds=2/-Warray-bounds/g' \
    -e 's/-Wcast-align=strict/-Wcast-align/g' -e 's/-Wstringop-overflow=4//g' -e 's/-Wuse-after-free=3//g' \
    -e 's/-fsanitize=bounds-strict//g' -e 's/-Wno-stringop-overread//g' -e 's/-fstack-clash-protection//g' \
    debug/compile_commands.json > test/compile_commands.json

  echo "Running tests"
  ctest --rerun-failed --output-on-failure --test-dir debug
}

cleanup() {
  [ -z "${MYMPD_BUILDDIR+x}" ] && MYMPD_BUILDDIR="release"
  #build directories
  rm -rf "$MYMPD_BUILDDIR"
  rm -rf release
  rm -rf debug
  rm -rf package
  rm -rf test/build

  #htdocs
  rm -f htdocs/sw.js
  rm -f htdocs/js/bootstrap.js
  rm -f htdocs/js/i18n.js
  rm -f htdocs/css/bootstrap.css htdocs/css/bootstrap-icons.min.css htdocs/assets/bootstrap-icons.woff2
  rm -f htdocs/assets/openrpc.json
  rm -rf htdocs/assets/i18n

  #generated documentation
  rm -rf _site

  #compilation database
  rm -f src/compile_commands.json

  #caches
  rm -fr src/.cache
  rm -fr test/.cache
  rm -fr .cache

  #clang tidy
  rm -f "$STARTPATH/clang-tidy.out"
}

cleanuposc() {
  rm -rf osc
}

check_docs() {
  rc=0
  METHODS=$(grep -v '//' src/lib/api/api.h | grep 'X(MYMPD' | cut -d\( -f2 | cut -d\) -f1)
  for METHOD in $METHODS
  do
    if ! grep -q "$METHOD" contrib/openrpc/openrpc.json
    then
      echo_warn "API $METHOD not documented"
      rc=1
    fi
  done
  return "$rc"
}

check_includes() {
  rc=0
  FILES=$(find src/ -name \*.c)
  for FILE in $FILES
  do
    INCLUDES=$(grep "#include \"" "$FILE" | grep -v "compile_time.h" | cut -d\" -f2)
    for INCLUDE in $INCLUDES
    do
      if ! realpath "$INCLUDE" > /dev/null 2>&1
      then
        echo_error "Wrong include path in $FILE for $INCLUDE"
        rc=1
      fi
    done
    return "$rc"
  done
}

check_file() {
  FILE=$1
  if check_cmd cppcheck
  then
    echo "Running cppcheck"
    [ -z "${CPPCHECKOPTS+z}" ] && CPPCHECKOPTS="-q --force --enable=warning"
    #shellcheck disable=SC2086
    cppcheck $CPPCHECKOPTS "$FILE"
  else
    echo_warn "cppcheck not found"
  fi

  if check_cmd flawfinder
  then
    echo "Running flawfinder"
    [ -z "${FLAWFINDEROPTS+z}" ] && FLAWFINDEROPTS="-m3 --quiet --dataonly"
    #shellcheck disable=SC2086
    flawfinder $FLAWFINDEROPTS "$FILE"
  else
    echo_warn "flawfinder not found"
  fi

  if [ ! -f src/compile_commands.json ]
  then
    echo "src/compile_commands.json not found"
    echo "run: ./build.sh debug"
    exit 1
  fi

  if check_cmd clang-tidy
  then
    echo "Running clang-tidy"
    rm -f "$STARTPATH/clang-tidy.out"
    clang-tidy --config-file="$STARTPATH/.clang-tidy" "$FILE" > "$STARTPATH/clang-tidy.out" 2>/dev/null
    cat "$STARTPATH/clang-tidy.out"
  else
    echo_warn "clang-tidy not found"
  fi
}

check() {
  check_phrases
  if ! check_docs
  then
    return 1
  fi

  if ! check_includes
  then
    return 1
  fi

  if [ ! -f src/compile_commands.json ]
  then
    echo "src/compile_commands.json not found"
    echo "run: ./build.sh debug"
    return 1
  fi

  if check_cmd clang-tidy
  then
    echo "Running clang-tidy"
    rm -f "$STARTPATH/clang-tidy.out"
    cd src || exit 1
    find ./ -name '*.c' -exec clang-tidy \
      --config-file="$STARTPATH/.clang-tidy" {} + >> "$STARTPATH/clang-tidy.out" 2>/dev/null
    if [ -s "$STARTPATH/clang-tidy.out" ]
    then
      cat "$STARTPATH/clang-tidy.out"
      return 1
    fi
    cd .. || return 1
  else
    echo_warn "clang-tidy not found"
    return 1
  fi

  return 0
}

prepare() {
  cleanup
  SRC=$(ls -d "$STARTPATH"/* -1)
  mkdir -p package/build
  cd package/build || exit 1
  for F in $SRC
  do
    [ "$F" = "$STARTPATH/osc" ] && continue
    [ "$F" = "$STARTPATH/builder" ] && continue
    cp -a "$F" .
    rm -fr src/.cache
  done
}

pkgdebian() {
  check_cmd dpkg-buildpackage
  prepare
  cp -a contrib/packaging/debian .
  export LC_TIME="en_GB.UTF-8"
  tar -czf "../mympd_${VERSION}.orig.tar.gz" -- *

  SIGNOPT="--no-sign"
  if [ -n "${SIGN+x}" ] && [ "$SIGN" = "TRUE" ]
  then
    SIGNOPT="--sign-key=$GPGKEYID"
  else
    echo_warn "Package would not be signed"
  fi
  #shellcheck disable=SC2086
  dpkg-buildpackage -rfakeroot $SIGNOPT

  #get created package name
  PACKAGE=$(ls ../mympd_"${VERSION}"-1_*.deb)
  if [ "$PACKAGE" = "" ]
  then
    echo_error "Can't find package"
  fi

  if check_cmd lintian
  then
    echo "Checking package with lintian"
    lintian "$PACKAGE"
  else
    echo_warn "lintian not found, can't check package"
  fi
}

pkgdocker() {
  check_cmd docker
  [ -z "${DOCKERFILE+x}" ] && DOCKERFILE="Dockerfile.alpine"
  prepare
  docker build --rm -t mympd -f "contrib/packaging/docker/$DOCKERFILE" .
}

pkgbuildx() {
  check_cmd docker
  if [ ! -x ~/.docker/cli-plugins/docker-buildx ]
  then
    echo "Docker buildx not found"
    echo "Quick start:"
    echo "  1. Download plugin: https://github.com/docker/buildx/releases/latest"
    echo "  2. Save it to file: ~/.docker/cli-plugins/docker-buildx"
    echo "  3. Make it executeable: chmod +x ~/.docker/cli-plugins/docker-buildx"
    echo ""
    echo "More info: https://www.docker.com/blog/getting-started-with-docker-for-arm-on-linux/"
    exit 1
  fi
  [ -z "${DOCKERFILE+x}" ] && DOCKERFILE="Dockerfile.alpine"
  [ -z "${PLATFORMS+x}" ] && PLATFORMS="linux/amd64,linux/arm64,linux/arm/v7,linux/arm/v6"
  prepare
  cp contrib/packaging/docker/"$DOCKERFILE" Dockerfile
  docker run --rm --privileged docker/binfmt:820fdd95a9972a5308930a2bdfb8573dd4447ad3
  if ! docker buildx ls | grep -q mympdbuilder
  then
    docker buildx create --name mympdbuilder
  fi
  docker buildx use mympdbuilder
  docker buildx inspect --bootstrap
  docker buildx build -t mympd --platform "$PLATFORMS" .
}

pkgalpine() {
  check_cmd abuild
  prepare
  tar -czf "mympd_${VERSION}.orig.tar.gz" -- *
  cp contrib/packaging/alpine/* .
  abuild checksum
  abuild -r
}

pkgrpm() {
  if [ -z "${1+x}" ]
  then
    TARONLY=""
  else
    TARONLY=$1
  fi
  check_cmd rpmbuild
  prepare
  SRC=$(ls)
  mkdir "mympd-${VERSION}"
  for F in $SRC
  do
    mv "$F" "mympd-${VERSION}"
  done
  tar -czf "mympd-${VERSION}.tar.gz" "mympd-${VERSION}"
  [ "$TARONLY" = "taronly" ] && return 0
  install -d "$HOME/rpmbuild/SOURCES"
  mv "mympd-${VERSION}.tar.gz" ~/rpmbuild/SOURCES/
  cp ../../contrib/packaging/rpm/mympd.spec .
  rpmbuild -ba mympd.spec
  if check_cmd rpmlint
  then
    echo "Checking package with rpmlint"
    ARCH=$(uname -p)
    rpmlint "$HOME/rpmbuild/RPMS/${ARCH}/mympd-${VERSION}-0.${ARCH}.rpm"
  else
    echo_warn "rpmlint not found, can't check package"
  fi
}

pkgarch() {
  check_cmd makepkg
  pkgrpm "taronly"
  cp contrib/packaging/arch/* .
  makepkg
  if [ -n "${SIGN+x}" ] && [ "$SIGN" = "TRUE" ]
  then
    KEYARG=""
    [ -z "${GPGKEYID+x}" ] || KEYARG="--key $GPGKEYID"
    #shellcheck disable=SC2086
    makepkg --sign $KEYARG mympd-*.pkg.tar.xz
  fi
  if check_cmd namcap
  then
    echo "Checking package with namcap"
    namcap PKGBUILD
    namcap "mympd-${VERSION}"*.pkg.tar.*
  else
    echo_warn "namcap not found, can't check package"
  fi
}

pkgosc() {
  if [ -z "${OSC_BIN+x}" ]
  then
    if ! OSC_BIN=$(command -v osc)
    then
      echo_error "Command osc not found"
      exit 1
    fi
  fi
  cleanup
  cleanuposc
  if [ -z "${OSC_REPO+x}" ]
  then
    if [ -f .git/HEAD ] && grep -q "master" .git/HEAD
    then
      OSC_REPO="home:jcorporation/myMPD"
    else
      OSC_REPO="home:jcorporation/myMPD-devel"
    fi
  fi

  mkdir osc
  cd osc || exit 1
  $OSC_BIN checkout "$OSC_REPO"
  rm -f "$OSC_REPO"/*

  cd "$STARTPATH" || exit 1
  pkgrpm taronly

  cd "$STARTPATH/osc" || exit 1
  cp "../package/build/mympd-${VERSION}.tar.gz" "$OSC_REPO/"
  cp ../contrib/packaging/rpm/mympd.spec "$OSC_REPO/"
  cp ../contrib/packaging/arch/PKGBUILD "$OSC_REPO/"

  cp ../contrib/packaging/debian/changelog "$OSC_REPO/debian.changelog"
  cp ../contrib/packaging/debian/control "$OSC_REPO/debian.control"
  cp ../contrib/packaging/debian/rules "$OSC_REPO/debian.rules"

  cat > "$OSC_REPO/mympd.dsc" << EOL
Format: 3.0 (quilt)
Source: mympd
Binary: mympd
Architecture: any
Version: ${VERSION}-1
Maintainer: Juergen Mang <mail@juergenmang.de>
Homepage: https://jcorporation.github.io/myMPD/
Standards-Version: 4.1.2
Build-Depends: debhelper (>= 10),
               cmake,
               debhelper-compat (= 13),
               perl,
               gzip,
               jq,
               libssl-dev,
               libid3tag0-dev,
               libflac-dev,
               liblua5.4-dev,
               lua5.4,
               libpcre2-dev,
               libutf8proc-dev
Package-List:
 mympd deb sound optional arch=any
Files:
 27e176a3ca9abaad8c3889b46979d5f7 2461866 mympd-${VERSION}.tar.gz
 5156b27693879e37f5008d032263ed1e 1780 mympd-${VERSION}-1.diff.tar.gz
EOL

  cd "$OSC_REPO" || exit 1
  $OSC_BIN addremove
  $OSC_BIN st
  $OSC_BIN vc -m "Update"
  $OSC_BIN commit -m "Update"
}

installdeps() {
  echo "Platform: $(uname -m)"
  if [ -f /etc/debian_version ]
  then
    apt-get install -y --no-install-recommends \
      gcc cmake perl libssl-dev libid3tag0-dev libflac-dev liblua5.4-dev lua5.4 \
      build-essential pkg-config libpcre2-dev gzip jq whiptail \
      libutf8proc-dev
  elif [ -f /etc/arch-release ]
  then
    #arch
    pacman -Sy gcc base-devel cmake perl openssl libid3tag flac lua pkgconf pcre2 \
      gzip jq libnewt libutf8proc
  elif [ -f /etc/alpine-release ]
  then
    #alpine
    apk add cmake perl openssl-dev libid3tag-dev flac-dev lua5.4-dev lua5.4 \
      alpine-sdk linux-headers pkgconf pcre2-dev gzip jq newt ca-certificates utf8proc-dev \
      samurai
  elif [ -f /etc/SuSE-release ]
  then
    #suse
    zypper install gcc cmake pkgconfig perl openssl-devel libid3tag-devel flac-devel \
      lua-devel unzip pcre2-devel gzip jq whiptail utf8proc-devel
  elif [ -f /etc/redhat-release ]
  then
    #fedora
    dnf install gcc cmake pkgconfig perl openssl-devel libid3tag-devel flac-devel \
      lua-devel unzip pcre2-devel gzip jq whiptail utf8proc-devel
  else
    echo_warn "Unsupported distribution detected."
    echo "You should manually install:"
    echo "  - gcc or clang"
    echo "  - cmake"
    echo "  - pkgconfig"
    echo "  - perl"
    echo "  - gzip"
    echo "  - jq"
    echo "  - whiptail / newt"
    echo "  - openssl (devel)"
    echo "  - flac (devel)"
    echo "  - libid3tag (devel)"
    echo "  - liblua5.4 (devel)"
    echo "  - libpcre2 (devel)"
    echo "  - utf8proc (devel)"
    echo "For local html documentation:"
    echo "  - Sphinx"
    echo "  - Sphinx Book Theme"
    echo "  - Sphinx Copy Button"
  fi
}

updatelibmpdclient() {
  check_cmd git meson

  cd dist/libmpdclient || exit 1

  TMPDIR=$(mktemp -d)
  cd "$TMPDIR" || exit 1
  git clone --depth=1 -b master https://github.com/MusicPlayerDaemon/libmpdclient.git
  cd libmpdclient || exit 1
  meson setup . output

  cd "$STARTPATH/dist/libmpdclient" || exit 1
  install -d src
  install -d include/mpd
  install -d LICENSES

  rsync -av --delete "$TMPDIR/libmpdclient/src/" ./src/
  rsync -av --delete "$TMPDIR/libmpdclient/include/mpd/" ./include/mpd/

  rsync -av "$TMPDIR/libmpdclient/output/include/mpd/version.h" include/mpd/version.h
  rsync -av "$TMPDIR/libmpdclient/output/config.h" include/config.h

  rsync -av "$TMPDIR/libmpdclient/LICENSES/" LICENSES/

  rm -rf "$TMPDIR"
}

#Also deletes stale installations in other locations.
#
uninstall() {
  #cmake does not provide an uninstall target, instead its manifest is of use at least for
  #the binaries
  if [ -f "$STARTPATH/release/install_manifest.txt" ]
  then
    xargs rm -f < "$STARTPATH/release/install_manifest.txt"
  fi
  [ -z "${DESTDIR+x}" ] && DESTDIR=""
  #CMAKE_INSTALL_PREFIX="/usr"
  rm -f "$DESTDIR/usr/bin/mympd"
  rm -rf "$DESTDIR/usr/share/doc/mympd"
  rm -f "$DESTDIR/usr/share/man/man1/mympd.1.gz"
  #CMAKE_INSTALL_PREFIX="/usr/local"
  rm -f "$DESTDIR/usr/local/bin/mympd"
  rm -rf "$DESTDIR/usr/local/share/doc/mympd"
  rm -f "$DESTDIR/usr/local/share/man/man1/mympd.1.gz"
  #CMAKE_INSTALL_PREFIX="/opt/mympd/"
  rm -rf "$DESTDIR/opt/mympd"
  #systemd
  rm -f "$DESTDIR/usr/lib/systemd/system/mympd.service"
  rm -f "$DESTDIR/lib/systemd/system/mympd.service"
  #sysVinit, open-rc
  if [ -z "$DESTDIR" ] && [ -f "/etc/init.d/mympd" ]
  then
    echo "SysVinit / OpenRC-script /etc/init.d/mympd found."
    echo "Make sure it isn't part of any runlevel and delete by yourself"
    echo "or invoke with purge instead of uninstall."
  fi
}

purge() {
  [ -z "${DESTDIR+x}" ] && DESTDIR=""
  #CMAKE_INSTALL_PREFIX="/usr"
  rm -rf "$DESTDIR/var/lib/mympd"
  rm -rf "$DESTDIR/var/lib/private/mympd"
  rm -rf "$DESTDIR/var/cache/mympd"
  rm -rf "$DESTDIR/var/cache/private/mympd"
  rm -f "$DESTDIR/etc/init.d/mympd"
  rm -rf "$DESTDIR/usr/share/doc/mympd"
  rm -f "$DESTDIR/usr/share/man/man1/mympd.1.gz"
  #CMAKE_INSTALL_PREFIX="/opt/mympd/"
  rm -rf "$DESTDIR/var/opt/mympd"
  #remove user
  if getent passwd mympd > /dev/null
  then
    if check_cmd_silent userdel
    then
      userdel mympd
    elif check_cmd_silent deluser
    then
      #alpine
      deluser mympd
    else
      echo_error "Can not remove user mympd"
      return 1
    fi
  fi
  #remove group
  if getent group mympd > /dev/null
  then
    if check_cmd_silent groupdel
    then
      groupdel mympd
    elif check_cmd_silent delgroup
    then
      #alpine
      delgroup mympd
    else
      echo_error "Can not remove group mympd"
      return 1
    fi
  fi
}

check_phrases() {
  check_cmd jq
  echo "Validating translation phrases"
  for F in "i18n/json/"*.json
  do
    if ! jq "." "$F" > /dev/null
    then
      echo "Invalid json: $F"
      exit 1
    fi
  done
}

# Create an JavaScript object from compile_time.h.in
# This is used to define global defaults.
create_js_defines() {
  install -d "$MYMPD_BUILDDIR/htdocs/js"
  printf "const defaults = " > "$MYMPD_BUILDDIR/htdocs/js/defines.js"
  {
    I=0
    printf "{"
    perl -npe 's/\\\n//g; s/^\s+//g' < "$STARTPATH/src/compile_time.h.in" \
      | perl -ne 's/MPD_TAG_ARTIST/"Artist"/g; s/""//g;
      if (not /\$/ and /^#define ((MYMPD|PARTITION)_\w+)\s+(\S+)/) {
        print "$1|$3\n";
      }
    ' | while IFS="|" read -r KEY VALUE
      do
        [ "$I" -gt 0 ] && echo ","
        if JSON_VALUE=$(printf '{"value": %s}' "$VALUE" | jq -r '.value | fromjson' 2>/dev/null)
        then
          printf '"%s":%s' "$KEY" "$JSON_VALUE"
        else
          printf '"%s":%s' "$KEY" "$VALUE"
        fi
        I=$((I+1))
      done
      printf "}"
  } | jq -r "." >> "$MYMPD_BUILDDIR/htdocs/js/defines.js"
  echo ";" >> "$MYMPD_BUILDDIR/htdocs/js/defines.js"

  # Keep the home-screen icon picker in sync with the Bootstrap Icons stylesheet.
  printf "const bootstrapIconNames = " >> "$MYMPD_BUILDDIR/htdocs/js/defines.js"
  perl -0777 -ne 'while (/\.bi-([a-z0-9-]+)::before/g) { print "$1\n"; }' \
    "$STARTPATH/dist/bootstrap-icons/bootstrap-icons.min.css" \
    | sort -u \
    | jq -Rsc 'split("\n") | map(select(length > 0))' >> "$MYMPD_BUILDDIR/htdocs/js/defines.js"
  echo ";" >> "$MYMPD_BUILDDIR/htdocs/js/defines.js"
}

createi18n() {
  check_cmd perl
  install -d "$MYMPD_BUILDDIR/htdocs/js"
  echo "Creating i18n json"
  if ! perl ./i18n/translate.pl
  then
    echo "Error creating translation files"
    exit 1
  fi
  #json to js
  printf "const i18n = " > "$MYMPD_BUILDDIR/htdocs/js/i18n.js"
  BYTES=$(wc -c < i18n/json/i18n.json)
  BYTES=$((BYTES-1))
  head -c "$BYTES" "i18n/json/i18n.json" >> "$MYMPD_BUILDDIR/htdocs/js/i18n.js"
  echo ";" >> "$MYMPD_BUILDDIR/htdocs/js/i18n.js"
  #Update serviceworker
  TO_CACHE=""
  for CODE in $(jq -r "select(.missingPhrases < 100) | keys[]" "$STARTPATH/i18n/json/i18n.json" | grep -v "default")
  do
    TO_CACHE="${TO_CACHE}\nsubdir + '/assets/i18n/${CODE}.json',"
  done
  sed -e "s|__VERSION__|${VERSION}|g" -e "s|__I18NASSETS__|${TO_CACHE}|g" htdocs/sw.js.in > "$MYMPD_BUILDDIR/htdocs/sw.js"
}


sbuild_chroots() {
  if [ "$(id -u)" != "0" ]
  then
    echo "Must be run as root:"
    echo "  sudo -E ./build.sh sbuild_chroots"
    exit 1
  fi
  [ -z "${WORKDIR+x}" ] && WORKDIR="$STARTPATH/builder"
  [ -z "${DISTROS+x}" ] && DISTROS="bullseye buster"
  [ -z "${TARGETS+x}" ] && TARGETS="armhf armel"
  [ -z "${DEBIAN_MIRROR+x}" ] && DEBIAN_MIRROR="http://ftp.de.debian.org/debian"
  [ -z "${DEBOOTSTRAP+x}" ] && DEBOOTSTRAP="debootstrap"

  check_cmd sbuild "$DEBOOTSTRAP"

  mkdir -p "${WORKDIR}/chroot"
  mkdir -p "${WORKDIR}/cache"

  for DIST in ${DISTROS}
  do
    for ARCH in ${TARGETS}
    do
      CHROOT="${DIST}-${ARCH}"
      echo "Creating chroot for $CHROOT"
      if [ -d "${WORKDIR}/chroot/${CHROOT}" ]
      then
        echo "chroot ${CHROOT} already exists... skipping."
        continue
      fi
      $DEBOOTSTRAP --arch="${ARCH}" --variant=buildd --cache-dir="${WORKDIR}/cache" \
        --include=fakeroot,build-essential "${DIST}" "${WORKDIR}/chroot/${CHROOT}/" "${DEBIAN_MIRROR}"

      grep "${CHROOT}" /etc/schroot/schroot.conf || cat << EOF >> /etc/schroot/schroot.conf

[${CHROOT}]
description=Debian ${DIST} ${ARCH}
directory=${WORKDIR}/chroot/${CHROOT}
groups=sbuild-security
EOF
    done
  done
}

sbuild_build() {
  if [ "$(id -u)" != "0" ]
  then
    echo "Must be run as root:"
    echo "  sudo -E ./build.sh sbuild_build"
    exit 1
  fi
  [ -z "${WORKDIR+x}" ] && WORKDIR="$STARTPATH/builder"
  [ -z "${DISTROS+x}" ] && DISTROS="bullseye buster"
  [ -z "${TARGETS+x}" ] && TARGETS="armhf armel"

  check_cmd sbuild

  prepare
  cp -a contrib/packaging/debian .
  export LC_TIME="en_GB.UTF-8"
  tar -czf "../mympd_${VERSION}.orig.tar.gz" -- *
  cd ..
  #Compile for target distro/arch
  for DIST in ${DISTROS}
  do
    for ARCH in ${TARGETS}
    do
      CHROOT="${DIST}-${ARCH}"
      echo "Building ${DIST} for ${ARCH}"
      mkdir -p "${WORKDIR}/builds/${CHROOT}"
      sbuild --arch="${ARCH}" -d unstable --chroot="${CHROOT}" build --build-dir="${WORKDIR}/builds/${CHROOT}"
    done
  done
  #cleanup package dir
  rm -rf "$STARTPATH/package"
}

sbuild_cleanup() {
  if [ "$(id -u)" != "0" ]
  then
    echo "Must be run as root:"
    echo "  sudo -E ./build.sh sbuild_cleanup"
    exit 1
  fi
  [ -z "${WORKDIR+x}" ] && WORKDIR="$STARTPATH/builder"
  rm -rf "${WORKDIR}"
}

run_tsc() {
  if ! check_cmd npx
  then
    return 1
  fi
  echo "Running typescript compiler for validation"
  if ! npx tsc -p htdocs/js/jsconfig.json
  then
    return 1
  fi
  return 0
}

run_checkjs() {
  echo "Check for defined javascript functions"
  if ! linter/checkjs.pl
  then
    return 1
  fi
  return 0
}

run_eslint() {
  if ! check_cmd npx
  then
    return 1
  fi
  # Enforce minification of JavaScript
  MYMPD_MINIFY_JS=1
  createassets
  rc=0
  echo ""
  echo "Checking JavaScript source files"
  if ! npx eslint --no-warn-ignored htdocs/js
  then
    rc=1
  fi
  echo "Checking release files"
  if ! cat "$MYMPD_BUILDDIR/htdocs/sw.js" | npx eslint --stdin --stdin-filename htdocs/sw.js
  then
    rc=1
  fi
  if ! cat "$MYMPD_BUILDDIR/htdocs/js/mympd.js" | npx eslint --stdin --stdin-filename release/htdocs/js/mympd.js
  then
    rc=1
  fi
  echo "Checking minified release files"
  for F in htdocs/sw.min.js htdocs/js/mympd.min.js htdocs/js/i18n.min.js
  do
    if ! cat "$MYMPD_BUILDDIR/$F" | npx eslint --stdin --stdin-filename "release/$F"
    then
      rc=1
    fi
  done
  echo "Checking test files"
  if ! find htdocs/test -name "*.js" -exec npx eslint {} +
  then
    rc=1
  fi
  echo "Check for forbidden js functions"
  FORBIDDEN_CMDS="innerHTML outerHTML insertAdjacentHTML innerText getElements"
  if [ -f release/htdocs/js/mympd.min.js ]
  then
    for F in $FORBIDDEN_CMDS
    do
      if grep -q "$F" release/htdocs/js/mympd.min.js
      then
        echo_error "Found $F usage"
        rc=1
      fi
    done
  fi
  echo "Check for subdir usage"
  if grep -q -P "subdir\s*\+\s*\'[^/]" htdocs/js/*.js
  then
    echo_error "Wrong path found"
    rc=1
  fi
  return "$rc"
}

run_stylelint() {
  if ! check_cmd npx
  then
    return 1
  fi
  RC=0
  if ! find htdocs/ -name "*.css" ! -path "htdocs/css/bootstrap.css" -exec npx stylelint {} +
  then
    RC=1
  fi
  return "$RC"
}

run_htmlhint() {
  if ! check_cmd npx
  then
    return 1
  fi
  echo "Linting html"
  RC=0
  if ! find htdocs/ -name "*.html" -exec npx htmlhint {} +
  then
    RC=1
  fi
  HTML_LINT_DIR=$(mktemp -d)
  if ! assemblehtml "$HTML_LINT_DIR/index.html" ||
     ! npx htmlhint --config .htmlhintrc "$HTML_LINT_DIR/index.html"
  then
    RC=1
  fi
  rm -fr "$HTML_LINT_DIR"
  return "$RC"
}

run_luacheck() {
  lualibs
  if ! luacheck release/contrib/lualibs/
  then
    return 1
  fi
  return 0
}

run_doclint() {
  if ! check_cmd sphinx-lint
  then
    return 0
  fi
  echo "Running sphinx-lint"
  sphinx-lint docs || return 1
  return 0
}

run_doxygen() {
  DOC_DEST=$1
  if ! check_cmd doxygen
  then
    return 1
  fi
  echo "Running doxygen"
  install -d "$DOC_DEST/html/doxygen"
  ( cat Doxyfile ; echo "OUTPUT_DIRECTORY  = $DOC_DEST/html/doxygen" ) | doxygen -
}

run_jsdoc() {
  DOC_DEST=$1
  if ! check_cmd npx
  then
    return 1
  fi
  echo "Running jsdoc"
  install -d "$DOC_DEST/html/jsdoc"
  npx jsdoc htdocs/js/ -c jsdoc.json -d "$DOC_DEST/html/jsdoc/"
}

run_luadoc() {
  DOC_DEST=$1
  if ! check_cmd ldoc
  then
    return 1
  fi
  echo "Running ldoc"
  lualibs
  install -d "$DOC_DEST/html/luadoc"
  ldoc -d "$DOC_DEST/html/luadoc/" "$MYMPD_BUILDDIR/contrib/lualibs/mympd.lua"
}

create_doc() {
  DOC_DEST=$1
  install -d "$DOC_DEST" || return 1
  if [ -z "${SPHINX_EXECUTABLE:-}" ]
  then
    if ! check_cmd sphinx-build
    then
      echo "Sphinx not installed, can not create documentation"
      return 1
    fi
    SPHINX_EXECUTABLE="sphinx-build"
  else
    # Sphinx executable was discovered by cmake
    echo "Using Sphinx: $SPHINX_EXECUTABLE"
  fi
  ./build.sh api_doc "$DOC_DEST"

  $SPHINX_EXECUTABLE -M html docs "$DOC_DEST"
}

serve_doc() {
  DOC_DEST=$1
  if ! check_cmd sphinx-build
  then
    echo "Sphinx not installed, can not create documentation"
    return 1
  fi
  sphinx-autobuild -M html docs "$DOC_DEST"
}

translation_import() {
  #shellcheck disable=SC1091
  . "$STARTPATH/.secrets"
  if [ -z "${POEDITOR_TOKEN+x}" ]
  then
    echo_error "POEDITOR_TOKEN variable not set."
    exit 1
  fi
  LANG_SHORT=$1
  LANG_CODE=$2
  if RESPONSE=$(curl -s -f --show-error -X POST https://api.poeditor.com/v2/projects/export \
    -d api_token="$POEDITOR_TOKEN" \
    -d id="550213" \
    -d language="$LANG_SHORT" \
    -d type="key_value_json" \
    -d order="terms")
  then
    URL=$(echo "$RESPONSE" | jq -r ".result.url")
    if [ "$URL" != "null" ]
    then
      if curl -s -f --show-error "$URL" -o "i18n/json/$LANG_CODE.tmp"
      then
        mv "i18n/json/$LANG_CODE.tmp" "i18n/json/$LANG_CODE.json"
        return 0
      fi
    else
      echo_error "Download failed: $RESPONSE"
      return 1
    fi
  fi
  return 1
}

translation_import_all() {
  #shellcheck disable=SC1091
  . "$STARTPATH/.secrets"
  if [ -z "${POEDITOR_TOKEN+x}" ]
  then
    echo_error "POEDITOR_TOKEN variable not set."
    exit 1
  fi
  while IFS=":" read -r LANG_SHORT LANG_CODE LANG_DESC
  do
    [ "$LANG_CODE" = "en-US" ] && continue
    echo "$LANG_SHORT: $LANG_DESC"
    translation_import "$LANG_SHORT" "$LANG_CODE"
  done < i18n/i18n.txt
}

terms_export() {
  #shellcheck disable=SC1091
  . "$STARTPATH/.secrets"
  if [ -z "${POEDITOR_TOKEN+x}" ]
  then
    echo_error "POEDITOR_TOKEN variable not set."
    exit 1
  fi
  curl -s -f --show-error -X POST https://api.poeditor.com/v2/projects/upload \
    -F api_token="$POEDITOR_TOKEN" \
    -F id="550213" \
    -F updating="terms" \
    -F sync_terms="1" \
    -F file=@"i18n/json/phrases.json"
  echo ""
}

translation_export() {
  #shellcheck disable=SC1091
  . "$STARTPATH/.secrets"
  if [ -z "${POEDITOR_TOKEN+x}" ]
  then
    echo_error "POEDITOR_TOKEN variable not set."
    exit 1
  fi
  LANG_SHORT=$1
  UPLOAD_FILE=$2
  curl -s -f --show-error -X POST https://api.poeditor.com/v2/projects/upload \
    -F api_token="$POEDITOR_TOKEN" \
    -F id="550213" \
    -F updating="translations" \
    -F language="$LANG_SHORT" \
    -F file=@"$UPLOAD_FILE"
  echo ""
}

case "$ACTION" in
  release|MinSizeRel)
    buildrelease "Release"
  ;;
  RelWithDebInfo)
    buildrelease "RelWithDebInfo"
  ;;
  install)
    installrelease
  ;;
  releaseinstall)
    buildrelease "Release"
    installrelease
  ;;
  debug|asan|tsan|ubsan)
    builddebug
  ;;
  test)
    buildtest
  ;;
  jstest)
    check_cmd node
    node --test htdocs/test/unit/*.test.js
  ;;
  function-coverage)
    check_cmd python3
    shift
    python3 "$STARTPATH/test/function_coverage.py" "$@"
  ;;

  apitest)
    check_cmd node
    shift
    node "$STARTPATH/htdocs/test/apitest/apitest-cli.mjs" "$@"
  ;;
  fuzzer)
    check_cmd node
    shift
    node "$STARTPATH/htdocs/test/fuzzer/fuzzer-cli.mjs" "$@"
  ;;
  installdeps)
    installdeps
  ;;
  cleanup)
    cleanup
    cleanuposc
  ;;
  check)
    if ! check
    then
      exit 1
    fi
  ;;
  check_file)
    if [ -z "${2+x}" ]
    then
      echo "Usage: $0 $1 <filename>"
      exit 1
    fi
    check_file "$2"
  ;;
  check_docs)
    check_docs
  ;;
  check_includes)
    check_includes
  ;;
  pkgdebian)
    pkgdebian
  ;;
  pkgdocker)
    pkgdocker
  ;;
  pkgbuildx)
    pkgbuildx
  ;;
  pkgalpine)
    pkgalpine
  ;;
  pkgrpm)
    pkgrpm
  ;;
  pkgarch)
    pkgarch
  ;;
  setversion)
    setversion
  ;;
  pkgosc)
    pkgosc
  ;;
  addmympduser)
    addmympduser
  ;;
  libmpdclient)
    updatelibmpdclient
  ;;
  bootstrap)
    updatebootstrap
    updatebootstrapicons
  ;;
  bootstrapicons)
    updatebootstrapicons
  ;;
  uninstall)
    uninstall
  ;;
  purge)
    uninstall
    purge
  ;;
  terms_export)
    terms_export
    ;;
  trans_export)
    if [ -z "${2+x}" ] || [ -z "${3+x}" ]
    then
      echo "Usage: $0 $1 <code short> <file>"
      echo "  e.g. $0 $1 de i18n/json/de-DE.json"
      exit 1
    fi
    translation_export  "$2" "$3"
    ;;
  trans_import)
    if [ -z "${2+x}" ] || [ -z "${3+x}" ]
    then
      echo "Usage: $0 $1 <code short> <lang code full>"
      echo "  e.g. $0 $1 de de-DE"
      exit 1
    fi
    translation_import "$2" "$3"
  ;;
  trans_import_all)
    translation_import_all
  ;;
  translate)
    i18n/translate.pl verbose
  ;;
  transstatus)
    i18n/translate.pl
  ;;
  createassets)
    createassets
  ;;
  copyassets|debugassets)
    copyassets
  ;;
  sbuild_chroots)
    sbuild_chroots
  ;;
  sbuild_build)
    sbuild_build
  ;;
  sbuild_cleanup)
    sbuild_cleanup
  ;;
  lint)
    run_htmlhint
    run_eslint
    run_jsdoc "$MYMPD_BUILDDIR"
    run_stylelint
    #run_tsc
    run_checkjs
    run_luacheck
    run_doclint
  ;;
  eslint)
    run_eslint
  ;;
  stylelint)
    run_stylelint
  ;;
  htmlhint)
    run_htmlhint
  ;;
  doclint)
    run_doclint
  ;;
  luacheck)
    run_luacheck
  ;;
  luascript_index)
    luascript_index
  ;;
  api_doc)
    if [ -z "${2+x}" ]
    then
      echo "Usage: $0 $1 <destination folder>"
      exit 1
    fi
    install -d "$2/html/assets/"
    if ! run_doxygen "$2"
    then
      echo "Could not create backend api documentation"
      exit 1
    fi
    if ! run_jsdoc "$2"
    then
      echo "Could not create frontend api documentation"
      exit 1
    fi
    if ! run_luadoc "$2"
    then
      echo "Could not create lua api documentation"
      exit 1
    fi
    cp -v contrib/openrpc/openrpc.json "$2/html/assets/openrpc.json"
    cp -v htdocs/test/apidoc/create-apidoc.js "$2/html/assets/"
    cp -v htdocs/js/api/apidoc.js "$2/html/assets/"
    cp -v htdocs/test/openrpc.js "$2/html/assets/"
    cp -v dist/bootstrap/js/bootstrap.bundle.min.js "$2/html/assets/"
  ;;
  doc)
    if [ -z "${2+x}" ]
    then
      echo "Usage: $0 $1 <destination folder>"
      exit 1
    fi
    create_doc "$2"
    ;;
  serve_doc)
    if [ -z "${2+x}" ]
    then
      echo "Usage: $0 $1 <destination folder>"
      exit 1
    fi
    create_doc "$2"
    serve_doc "$2"
    ;;
  cloc)
    cloc --exclude-dir=dist .
  ;;
  *)
    echo "Usage: $0 <option>"
    echo "Version: ${VERSION}"
    echo ""
    echo "Build options:"
    echo "  release:          build release files in directory release (stripped)"
    echo "  RelWithDebInfo:   build release files in directory release (with debug info)"
    echo "  install:          installs release files from directory release"
    echo "                    following environment variables are respected"
    echo "                      - DESTDIR=\"\""
    echo "  releaseinstall:   calls release and install afterwards"
    echo "  debug:            builds debug files in directory debug,"
    echo "                    serves assets from htdocs"
    echo "  asan|tsan|ubsan:  builds debug files in directory debug"
    echo "                    linked with the sanitizer and serves assets from htdocs"
    echo "  test:             builds and runs the unit tests in directory debug"
    echo "                    linked with libasan3"
    echo "  jstest:           runs frontend JavaScript unit tests with Node.js"
    echo "  function-coverage: reports static JS/C function and API method references"
    echo "                    pass --details to list unreferenced functions and API methods"

    echo "  apitest:          runs API integration tests against a configured disposable instance"
    echo "                    set MYMPD_API_TEST_URL to a disposable instance"
    echo "  fuzzer:           fuzzes API methods against a disposable instance"
    echo "                    set MYMPD_FUZZER_URL; use './build.sh fuzzer --help' for options"
    echo "  installdeps:      installs build and runtime dependencies"
    echo "  createassets:     creates the minfied and compressed dist files"
    echo "                    following environment variables are respected"
    echo "                      - MYMPD_BUILDDIR=\"release\""
    echo "  copyassets:       copies the assets from dist to the source tree"
    echo "                    for debug builds without embedded assets"
    echo "                    following environment variables are respected"
    echo "                      - MYMPD_BUILDDIR=\"debug\""
    echo "  bootstrap:        compiles used Bootstrap CSS and JavaScript components"
    echo "                      - BOOTSTRAP_VERSION=\"6.0.0-alpha.2\""
    echo "                      - SASS_VERSION=\"2.3.0\""
    echo "                      - ESBUILD_VERSION=\"0.25.5\""
    echo "                      - AUTOPREFIXER_VERSION=\"10.4.21\""
    echo "                      - POSTCSS_VERSION=\"8.5.3\""
    echo "                      - POSTCSS_CLI_VERSION=\"11.0.1\""
    echo "  bootstrapicons:   downloads Bootstrap Icons assets"
    echo "                      - BOOTSTRAP_ICONS_VERSION=\"1.13.2\""
    echo ""
    echo "Translation options:"
    echo "  translate:        builds the translation file for debug builds"
    echo "  transstatus:      shows the translation status"
    echo "  trans_import:     Import a translation from poeditor.com"
    echo "  trans_import_all: Import all translations from poeditor.com"
    echo "  trans_export:     Exports a translation to poeditor.com"
    echo "  terms_export:     Exports the terms to poeditor.com"
    echo ""
    echo "Check options:"
    echo "  check:            runs clang-tidy on source files"
    echo "  check_file:       same as check, but for one file, second arg must be the file"
    echo "  check_docs        checks the documentation for missing API methods"
    echo "  check_includes:   checks for valid include paths"
    echo "  lint:             runs linters for javascript, css, html and documentation"
    echo "  doclint:          check for valid reStructuredText in the docs folder"
    echo "  eslint:           combines javascript files and runs eslint"
    echo "  stylelint:        runs stylelint (lints css files)"
    echo "  htmlhint:         runs htmlhint (lints html files)"
    echo "  luacheck:         runs luacheck (lints lua libraries)"
    echo ""
    echo "Cleanup options:"
    echo "  cleanup:          cleanup source tree"
    echo "  uninstall:        removes myMPD files, leaves configuration and "
    echo "                    state files in place"
    echo "                    following environment variables are respected"
    echo "                      - DESTDIR=\"\""
    echo "  purge:            removes all myMPD files, also your init scripts"
    echo "                    following environment variables are respected"
    echo "                      - DESTDIR=\"\""
    echo ""
    echo "Packaging options:"
    echo "  pkgalpine:        creates the alpine package"
    echo "  pkgarch:          creates the arch package"
    echo "                    following environment variables are respected"
    echo "                      - SIGN=\"FALSE\""
    echo "                      - GPGKEYID=\"\""
    echo "  pkgdebian:        creates the debian package"
    echo "                    following environment variables are respected"
    echo "                      - SIGN=\"FALSE\""
    echo "                      - GPGKEYID=\"\""
    echo "  pkgdocker:        creates the docker image (Alpine Linux based)"
    echo "                    following environment variables are respected"
    echo "                      - DOCKERFILE=\"Dockerfile.alpine\""
    echo "  pkgbuildx:        creates a multiarch docker image with buildx"
    echo "                    following environment variables are respected"
    echo "                      - DOCKERFILE=\"Dockerfile.alpine\""
    echo "                      - PLATFORMS=\"linux/amd64,linux/arm64,linux/arm/v7,linux/arm/v6\""
    echo "  pkgrpm:           creates the rpm package"
    echo "  pkgosc:           updates the open build service repository"
    echo "                    following environment variables are respected"
    echo "                      - OSC_REPO=\"home:jcorporation/myMPD\""
    echo "  sbuild_chroots:   creates chroots for debian crosscompile"
    echo "                    must be run as root"
    echo "                    following environment variables are respected"
    echo "                      - WORKDIR=\"$STARTPATH/builder\""
    echo "                      - DISTROS=\"buster stretch\""
    echo "                      - TARGETS=\"armhf armel\""
    echo "                      - DEBIAN_MIRROR=\"http://ftp.de.debian.org/debian\""
    echo "                      - DEBOOTSTRAP=\"debootstrap\""
    echo "  sbuild_build:     builds the packages for targets and distros"
    echo "                    must be run as root"
    echo "                    following environment variables are respected"
    echo "                      - WORKDIR=\"$STARTPATH/builder\""
    echo "                      - DISTROS=\"buster stretch\""
    echo "                      - TARGETS=\"armhf armel\""
    echo "  sbuild_cleanup:   removes the builder and package directory"
    echo "                    must be run as root"
    echo "                    following environment variables are respected"
    echo "                      - WORKDIR=\"$STARTPATH/builder\""
    echo ""
    echo "Misc options:"
    echo "  addmympduser:     adds mympd group and user"
    echo "  luascript_index:  creates the json index of lua scripts"
    echo "  cloc:             runs cloc (count lines of code)"
    echo ""
    echo "Documentation options"
    echo "  api_doc:          generates the api documentation"
    echo "  doc:              generates the html documentation"
    echo "  serve_doc:        generates the html documentation and runs a development server"
    echo ""
    echo "Source update options:"
    echo "  libmpdclient:     updates libmpdclient"
    echo "  setversion:       sets version and date in packaging files from CMakeLists.txt"
    echo ""
    exit 1
  ;;
esac

exit 0
