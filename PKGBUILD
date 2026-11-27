pkgname=atelier-bin
pkgver=1.1.1
pkgrel=1
pkgdesc="Atelier - Gestor de juegos en la nube"
options=("!strip")
arch=('x86_64')
url="https://github.com/tu-usuario/atelier"
license=('MIT')
depends=('webkit2gtk-4.1' 'gtk3' 'cairo' 'pango' 'glib2' 'glibc' 'lutris' 'rclone' 'squashfs-tools' 'squashfuse' 'flatpak' 'libsecret' 'fuse-overlayfs')

# El archivo .deb debe estar junto a este PKGBUILD o en la ruta de compilación local
source=()
sha256sums=()

package() {
  cd "$srcdir"
  rm -f data.tar.*
  
  # Buscar el deb (en la carpeta actual si lo descargaron, o en la de compilación si eres tú)
  if [ -f "$srcdir/../Atelier_${pkgver}_amd64.deb" ]; then
    DEB_PATH="$srcdir/../Atelier_${pkgver}_amd64.deb"
  else
    DEB_PATH="$srcdir/../src-tauri/target/release/bundle/deb/Atelier_${pkgver}_amd64.deb"
  fi
  
  ar x "$DEB_PATH" data.tar.gz
  bsdtar -xf data.tar.* -C "$pkgdir/"
}
