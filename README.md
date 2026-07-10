# PayPlus Backend API - Cloud Version

Node.js + Express Backend API for PayPlus payment platform.

## Features

- User authentication with JWT
- Store management
- Transaction handling (withdraw, transfer)
- SQLite database
- CORS enabled

## Deployment on Railway

### Requirements

- GitHub account
- Railway account (https://railway.app)

### Steps

1. Connect Railway to your GitHub repository
2. Set environment variables in Railway dashboard:
   - `JWT_SECRET` - Your secret key
   - `NODE_ENV` - set to "production"

3. Railway will automatically:
   - Install dependencies
   - Run `npm start`
   - Deploy to production

### API Endpoints

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

#### Store Management
- `POST /api/store/setup` - Setup store
- `GET /api/store/info` - Get store information

#### Transactions
- `GET /api/transactions` - Get transaction history
- `POST /api/transactions/withdraw` - Withdraw funds
- `POST /api/transactions/transfer` - Transfer funds

#### Health Check
- `GET /api/health` - Check server status

## Environment Variables

```
PORT=5000
NODE_ENV=production
JWT_SECRET=your_secret_key_here
DB_PATH=./database.db
```

## License

ISC
