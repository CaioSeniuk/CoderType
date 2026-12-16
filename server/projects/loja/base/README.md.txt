# Loja Tecla

Projeto completo montado no CoderType: uma API em .NET 10 com Entity Framework (SQLite) e um site em Angular.

## API

Precisa do .NET SDK 10. Na pasta deste projeto:

```
dotnet tool install --global dotnet-ef --version "10.*"
dotnet ef migrations add Inicial --project api
dotnet ef database update --project api
dotnet run --project api --urls http://localhost:5080
```

## Site

Precisa do Node.js 22 ou mais novo. Com a API rodando:

```
cd web
npm install
npm start
```

Abra http://localhost:4200.
