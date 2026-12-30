import { appendFile, readFile } from 'node:fs/promises'
const packages = ['@fontsource-variable/noto-sans-thai', 'react', 'react-dom', 'scheduler', 'lucide-react']
const notices = await Promise.all(
  packages.map(async (name) => {
    const license = await readFile('node_modules/' + name + '/LICENSE', 'utf8')
    return name + '\n' + license
  }),
)
await appendFile(
  process.argv[2] === 'pages' ? 'dist/thaicopy/index.html' : 'dist/index.html',
  '\n<!-- Third-party licenses\n' + notices.join('\n').replaceAll('-->', '-- >') + '\n-->\n',
)
