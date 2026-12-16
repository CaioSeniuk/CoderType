dotnet tool install --global dotnet-ef --version "10.*"
dotnet ef migrations add Inicial --project api
dotnet ef database update --project api
dotnet run --project api --urls http://localhost:5080
