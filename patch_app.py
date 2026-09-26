import sys

with open("src/App.tsx", "r") as f:
    content = f.read()

import_idx = content.find("import Sidebar from './components/Sidebar';")
if import_idx == -1:
    print("Cannot find import")
    sys.exit(1)

content = content[:import_idx] + "import { EmulatorManager } from './components/EmulatorManager';\n" + content[import_idx:]

start_sig = '          ) : activeTab === "emulators" ? ('
end_sig = '              )}'

start_idx = content.find(start_sig)
end_idx = content.find(end_sig, start_idx) + len(end_sig)

if start_idx == -1 or end_idx == -1:
    print("Cannot find render block")
    sys.exit(1)

new_block = '          ) : activeTab === "emulators" ? (\n            <EmulatorManager />\n          )}'

content = content[:start_idx] + new_block + content[end_idx:]

with open("src/App.tsx", "w") as f:
    f.write(content)
print("Patched App.tsx!")
