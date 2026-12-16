using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<LojaContext>(options =>
    options.UseSqlite("Data Source=loja.db"));

var app = builder.Build();

app.Run();
