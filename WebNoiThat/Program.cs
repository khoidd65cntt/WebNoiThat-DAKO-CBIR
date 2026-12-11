using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;
using WebNoiThat.Data;
using WebNoiThat.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllersWithViews();

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddSingleton<CbirService>();

builder.Services.AddSession(options =>
{
    options.IdleTimeout = TimeSpan.FromMinutes(60);
    options.Cookie.HttpOnly = true;
    options.Cookie.IsEssential = true;
});

var authBuilder = builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "DAKO_Auth_" + Guid.NewGuid().ToString("N");
        options.LoginPath = "/TaiKhoan/DangNhap";
        options.AccessDeniedPath = "/TaiKhoan/TuChoiTruyCap";
        options.ExpireTimeSpan = TimeSpan.FromDays(7);
    })
    .AddCookie("External", options =>
    {
        options.Cookie.Name = "DAKO_External_Auth";
        options.ExpireTimeSpan = TimeSpan.FromMinutes(10);
    });

var googleClientId = builder.Configuration["Authentication:Google:ClientId"];
var googleClientSecret = builder.Configuration["Authentication:Google:ClientSecret"];
if (!string.IsNullOrWhiteSpace(googleClientId) && !googleClientId.StartsWith("DAN_") &&
    !string.IsNullOrWhiteSpace(googleClientSecret) && !googleClientSecret.StartsWith("DAN_"))
{
    authBuilder.AddGoogle(options =>
    {
        options.SignInScheme = "External";
        options.ClientId = googleClientId;
        options.ClientSecret = googleClientSecret;
        options.Events.OnRedirectToAuthorizationEndpoint = context =>
        {
            var sep = context.RedirectUri.Contains('?') ? "&" : "?";
            context.Response.Redirect(context.RedirectUri + sep + "prompt=select_account");
            return Task.CompletedTask;
        };
        options.Events.OnRemoteFailure = context =>
        {
            var msg = Uri.EscapeDataString("Bạn đã hủy hoặc không thể đăng nhập bằng Google.");
            context.Response.Redirect($"/TaiKhoan/DangNhap?oauthError={msg}");
            context.HandleResponse();
            return Task.CompletedTask;
        };
    });
}

var fbAppId = builder.Configuration["Authentication:Facebook:AppId"];
var fbAppSecret = builder.Configuration["Authentication:Facebook:AppSecret"];
if (!string.IsNullOrWhiteSpace(fbAppId) && !fbAppId.StartsWith("DAN_") &&
    !string.IsNullOrWhiteSpace(fbAppSecret) && !fbAppSecret.StartsWith("DAN_"))
{
    authBuilder.AddFacebook(options =>
    {
        options.SignInScheme = "External";
        options.AppId = fbAppId;
        options.AppSecret = fbAppSecret;
        options.Scope.Clear();
        options.Scope.Add("public_profile");
        options.Fields.Add("name");
        options.Events.OnRemoteFailure = context =>
        {
            var msg = Uri.EscapeDataString("Bạn đã hủy hoặc không thể đăng nhập bằng Facebook.");
            context.Response.Redirect($"/TaiKhoan/DangNhap?oauthError={msg}");
            context.HandleResponse();
            return Task.CompletedTask;
        };
    });
}

builder.Services.AddHttpClient();

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseStaticFiles();

app.UseRouting();

app.UseSession();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllerRoute(
    name: "areas",
    pattern: "{area:exists}/{controller=Dashboard}/{action=Index}/{id?}");

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");

app.Run();