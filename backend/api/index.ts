import express from 'express';
import cors from 'cors';
import teamRouter from '../routers/teamRouter';
import countriesRouter from '../routers/countriesRouter';

const app = express();
app.use(cors());
// app.use(cors({
//   origin: 'https://vercel.app' // URL de tu Angular
// }));
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello World!');
});

app.use('/api/teams', teamRouter);
app.use('/api/countries', countriesRouter);

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});

export default app;