pkgname=ludus-bin
pkgver=1.0.1
pkgrel=1
pkgdesc="Ludus - Gestor de juegos en la nube"
options=("!strip")
arch=('x86_64')
url="https://github.com/tu-usuario/ludus"
license=('MIT')
depends=('webkit2gtk-4.1' 'gtk3' 'cairo' 'pango' 'glib2' 'glibc' 'lutris' 'rclone' 'squashfs-tools' 'squashfuse' 'flatpak' 'libsecret' 'fuse-overlayfs')

# El archivo .deb debe estar junto a este PKGBUILD o se descargará de la release en GitHub
source=()
sha256sums=()

package() {
  # Extraer el contenido del nuevo deb generado por Tauri directo al sistema de archivos del paquete
  cd "$srcdir"
  # Extraemos el data.tar.gz del deb
  ar x "$srcdir/../src-tauri/target/release/bundle/deb/Ludus_1.0.1_amd64.deb" data.tar.gz 2>/dev/null || ar x "$srcdir/../src-tauri/target/release/bundle/deb/ludus_1.0.1_amd64.deb" data.tar.gz
  bsdtar -xf data.tar.* -C "$pkgdir/"
}
