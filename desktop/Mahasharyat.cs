using System;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("MAHASHARYAT")]
[assembly: AssemblyProduct("MAHASHARYAT")]
[assembly: AssemblyCompany("DecoderSolution — Owned by Amol V Kandekar")]
[assembly: AssemblyCopyright("© 2026 DecoderSolution · Amol V Kandekar")]
[assembly: AssemblyDescription("Offline Maharashtra Bailgada & Ghoda-Bail Sharyat 3D racing game by Amol V Kandekar")]
[assembly: AssemblyVersion("1.1.0.0")]

internal static class Launcher
{
    internal static readonly string Data = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Mahasharyat");
    internal static string Installation;

    [STAThread]
    public static int Main(string[] args)
    {
        bool verify = args.Length == 1 && args[0] == "--verify";
        try
        {
            // Avoid simultaneous first-run extraction. Every game version has its
            // own files but uses the same profile and career save directory.
            using (var gate = new Mutex(false, @"Local\MahasharyatPackage"))
            {
                try { gate.WaitOne(); } catch (AbandonedMutexException) { }
                try { Unpack(); } finally { gate.ReleaseMutex(); }
            }
            AppDomain.CurrentDomain.AssemblyResolve += LoadWebView;
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            return GameWindow.RunGame(verify);
        }
        catch (Exception ex)
        {
            if (!verify) MessageBox.Show("Could not open MAHASHARYAT.\n\n" + ex.GetBaseException().Message,
                "MAHASHARYAT", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    private static Assembly LoadWebView(object sender, ResolveEventArgs args)
    {
        string name = new AssemblyName(args.Name).Name;
        if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms") return null;
        return Assembly.LoadFrom(Path.Combine(Installation, name + ".dll"));
    }

    private static string Digest(Stream stream)
    {
        using (var sha = SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(stream)).Replace("-", "");
    }

    private static void Unpack()
    {
        var assembly = Assembly.GetExecutingAssembly();
        using (var stream = assembly.GetManifestResourceStream("game.zip"))
        {
            Installation = Path.Combine(Data, "builds", Digest(stream).Substring(0,16));
            stream.Position = 0;
            using (var zip = new ZipArchive(stream, ZipArchiveMode.Read))
            {
                foreach (var entry in zip.Entries)
                {
                    string target = Path.GetFullPath(Path.Combine(Installation, entry.FullName));
                    if (!target.StartsWith(Installation + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                        throw new InvalidDataException("Unexpected file path in game package.");
                    if (entry.Name.Length == 0) continue;
                    Directory.CreateDirectory(Path.GetDirectoryName(target));
                    if (File.Exists(target) && new FileInfo(target).Length == entry.Length)
                    {
                        using (var disk = File.OpenRead(target))
                        using (var packed = entry.Open())
                            if (Digest(disk) == Digest(packed)) continue;
                    }
                    using (var packed = entry.Open())
                    using (var output = File.Create(target)) packed.CopyTo(output);
                }
            }
        }
    }
}

internal sealed class GameWindow : Form
{
    private const string Host = "game.mahasharyat.local";
    private readonly WebView2 view = new WebView2();
    private readonly PictureBox opening = new PictureBox();
    private FormWindowState previousState;
    private Rectangle previousBounds;

    public static int RunGame(bool verify)
    {
        CoreWebView2Environment.SetLoaderDllFolderPath(Launcher.Installation);
        try { CoreWebView2Environment.GetAvailableBrowserVersionString(); }
        catch (WebView2RuntimeNotFoundException)
        {
            if (!verify) MessageBox.Show("Install Microsoft Edge WebView2 Runtime for Windows x64, then reopen this game.", "MAHASHARYAT");
            return 2;
        }
        if (!verify) Application.Run(new GameWindow());
        return 0;
    }

    private GameWindow()
    {
        Text = "MAHASHARYAT";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(14, 9, 8);
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(800,480);
        var area = Screen.PrimaryScreen.WorkingArea;
        ClientSize = new Size(Math.Min(1366,area.Width-44), Math.Min(780,area.Height-74));
        opening.BackColor = BackColor;
        opening.SizeMode = PictureBoxSizeMode.Zoom;
        opening.Image = Image.FromFile(Path.Combine(Launcher.Installation, "game", "mahasharyat-logo.png"));
        opening.ClientSize = new Size(Math.Min(370,ClientSize.Width), Math.Min(340,ClientSize.Height));
        opening.Location = new Point((ClientSize.Width - opening.Width)/2,(ClientSize.Height - opening.Height)/2);
        opening.Anchor = AnchorStyles.None;
        view.Dock = DockStyle.Fill;
        view.DefaultBackgroundColor = BackColor;
        Controls.Add(view);
        Controls.Add(opening);
        opening.BringToFront();
        Shown += Start;
    }

    private async void Start(object sender, EventArgs args)
    {
        try
        {
            var environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Launcher.Data, "Profile"));
            if (IsDisposed) return;
            await view.EnsureCoreWebView2Async(environment);
            if (IsDisposed) return;
            var web = view.CoreWebView2;
            web.Settings.AreDefaultContextMenusEnabled = false;
            web.Settings.IsStatusBarEnabled = false;
            web.Settings.IsZoomControlEnabled = false;
            web.Settings.AreBrowserAcceleratorKeysEnabled = false;
            web.SetVirtualHostNameToFolderMapping(Host, Path.Combine(Launcher.Installation,"game"),
                CoreWebView2HostResourceAccessKind.DenyCors);
            web.NavigationStarting += (s,e) => {
                Uri address;
                if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out address) ||
                    address.Scheme != Uri.UriSchemeHttps || address.Host != Host) e.Cancel = true;
            };
            web.NewWindowRequested += (s,e) => e.Handled = true;
            web.ContainsFullScreenElementChanged += (s,e) => SetFullScreen(web.ContainsFullScreenElement);
            web.NavigationCompleted += (s,e) => {
                if (!e.IsSuccess) { Failed(e.WebErrorStatus.ToString()); return; }
                opening.Visible = false;
                if (opening.Image != null) opening.Image.Dispose();
                opening.Image = null;
                view.Focus();
            };
            web.Navigate("https://" + Host + "/index.html");
        }
        catch (Exception ex) { if (!IsDisposed) Failed(ex.GetBaseException().Message); }
    }

    private void Failed(string reason)
    {
        MessageBox.Show(this, "Could not start the game.\n\n" + reason, Text, MessageBoxButtons.OK, MessageBoxIcon.Error);
        Close();
    }

    private void SetFullScreen(bool full)
    {
        if (full)
        {
            previousState = WindowState;
            previousBounds = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            var screen = Screen.FromControl(this);
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = screen.Bounds;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = previousBounds;
            WindowState = previousState;
        }
    }
}
