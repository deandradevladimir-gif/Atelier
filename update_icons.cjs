const fs = require('fs');
const gba = fs.readFileSync('/tmp/gba.svg', 'utf8');
const ps2 = fs.readFileSync('/tmp/ps2.svg', 'utf8');
const ps1_color = fs.readFileSync('/tmp/ps1_color.svg', 'utf8');

let content = fs.readFileSync('./src/components/PlatformIcons.tsx', 'utf8');

content = content.replace(/export const PS1Icon = .*?\);/s, 
  `export const PS1Icon = ({ className, style }: { className?: string, style?: React.CSSProperties }) => (
  <div className={className} style={style} dangerouslySetInnerHTML={{ __html: \`${ps1_color.replace(/`/g, '\\`').replace(/\$/g, '\\$')}\`}} />
);`);

content += `
export const GBAIcon = ({ className, style }: { className?: string, style?: React.CSSProperties }) => (
  <div className={className} style={style} dangerouslySetInnerHTML={{ __html: \`${gba.replace(/`/g, '\\`').replace(/\$/g, '\\$')}\`}} />
);

export const PS2Icon = ({ className, style }: { className?: string, style?: React.CSSProperties }) => (
  <div className={className} style={style} dangerouslySetInnerHTML={{ __html: \`${ps2.replace(/`/g, '\\`').replace(/\$/g, '\\$')}\`}} />
);
`;

fs.writeFileSync('./src/components/PlatformIcons.tsx', content);
