import express from 'express'
const app = express()

import url from 'url'
import path from 'path'
const __dirname = path.dirname(url.fileURLToPath(import.meta.url))

app.use(express.static(path.join(__dirname, 'public')))

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'game.html'))
})

app.listen(3000, () => {
  console.log('Server running at http://localhost:3000')
})
