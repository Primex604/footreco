import express from 'express';
import cors from 'cors';
import { client } from '../lib/turso'

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello World!');
});

export default app;