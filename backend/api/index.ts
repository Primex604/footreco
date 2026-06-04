import express from 'express';
import cors from 'cors';
import teamRouter from '../routers/teamRouter';
import countriesRouter from '../routers/countriesRouter';
import migraTionController from  '../routers/migrationRouter';
import federationController from '../routers/federationsRouter';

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
app.use('/api/federations', federationController);

app.use('/api/migrate', migraTionController);

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0'; 

app.listen(Number(PORT), HOST, () => {
  console.log(`Server is runnning at http://${HOST}:${PORT}`);
});

export default app;