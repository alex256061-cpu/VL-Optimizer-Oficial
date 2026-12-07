// Extraído do GDZ 1.1.30 (app-main.js desobfuscado). Helper C# da aba Gamer.
const CS = String.raw`using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;

namespace GDZ {
// Processo auxiliar da aba Gamer. Fica aberto enquanto a mira "só no jogo" ou as cores do jogo
// estão ligadas: vê qual janela está na frente (é jogo? em qual monitor?) e liga a saturação
// do monitor do jogo pelo driver (NVIDIA: NVAPI; AMD: ADL) ou, sem driver compatível, pelo
// filtro de cor do Windows (Magnification). Quando o jogo sai da frente, volta ao valor que
// estava. Conversa com o GDZ por linhas no stdin/stdout; se o GDZ fechar (stdin acaba), devolve
// as cores e sai.
public static class Gamer {
  // ── Janela em primeiro plano ──
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
  [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr hWnd, uint flags);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool GetMonitorInfo(IntPtr hMon, ref MONITORINFOEX mi);
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, uint flags, StringBuilder name, ref uint size);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr LoadLibrary(string name);
  [DllImport("kernel32.dll", CharSet = CharSet.Ansi)] static extern IntPtr GetProcAddress(IntPtr h, string name);
  [StructLayout(LayoutKind.Sequential)] struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  struct MONITORINFOEX {
    public int cbSize; public RECT rcMonitor; public RECT rcWork; public uint dwFlags;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string szDevice;
  }

  static string MonitorDevice(IntPtr hwnd) {
    IntPtr m = MonitorFromWindow(hwnd, 2);
    if (m == IntPtr.Zero) return "";
    var mi = new MONITORINFOEX();
    mi.cbSize = Marshal.SizeOf(typeof(MONITORINFOEX));
    return GetMonitorInfo(m, ref mi) ? (mi.szDevice ?? "") : "";
  }

  static string ProcName(uint pid) {
    IntPtr h = OpenProcess(0x1000, false, pid);
    if (h == IntPtr.Zero) return "";
    try {
      var sb = new StringBuilder(1024);
      uint n = (uint)sb.Capacity;
      if (!QueryFullProcessImageName(h, 0, sb, ref n)) return "";
      string p = sb.ToString();
      int i = p.LastIndexOf('\\');
      string f = i >= 0 ? p.Substring(i + 1) : p;
      return f.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) ? f.Substring(0, f.Length - 4) : f;
    } finally { CloseHandle(h); }
  }

  // ── NVIDIA (NVAPI): Digital Vibrance, 0 = padrão (50% no painel), max = 100% ──
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate IntPtr NvQueryInterface(uint id);
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int NvInitialize();
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int NvAssocDisplay([MarshalAs(UnmanagedType.LPStr)] string name, out IntPtr disp);
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int NvGetDvc(IntPtr disp, uint output, ref NvDvcInfo info);
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int NvSetDvc(IntPtr disp, uint output, int level);
  [StructLayout(LayoutKind.Sequential)] struct NvDvcInfo { public uint version; public int current, min, max; }
  static NvAssocDisplay nvAssoc; static NvGetDvc nvGet; static NvSetDvc nvSet;

  static T Fn<T>(IntPtr p) where T : class { return p == IntPtr.Zero ? null : (T)(object)Marshal.GetDelegateForFunctionPointer(p, typeof(T)); }

  static bool NvLoad() {
    try {
      IntPtr lib = LoadLibrary("nvapi64.dll");
      if (lib == IntPtr.Zero) return false;
      var qi = Fn<NvQueryInterface>(GetProcAddress(lib, "nvapi_QueryInterface"));
      if (qi == null) return false;
      var init = Fn<NvInitialize>(qi(0x0150E828));
      nvAssoc = Fn<NvAssocDisplay>(qi(0x35C29134));
      nvGet = Fn<NvGetDvc>(qi(0x4085DE45));
      nvSet = Fn<NvSetDvc>(qi(0x172409B4));
      if (init == null || nvAssoc == null || nvGet == null || nvSet == null || init() != 0) { nvAssoc = null; return false; }
      return true;
    } catch { nvAssoc = null; return false; }
  }

  static bool NvRead(string dev, out IntPtr disp, out NvDvcInfo info) {
    info = new NvDvcInfo(); disp = IntPtr.Zero;
    if (nvAssoc == null || string.IsNullOrEmpty(dev)) return false;
    try {
      if (nvAssoc(dev, out disp) != 0 || disp == IntPtr.Zero) return false;
      info.version = (uint)(Marshal.SizeOf(typeof(NvDvcInfo)) | (1 << 16));
      return nvGet(disp, 0, ref info) == 0 && info.max > info.min;
    } catch { return false; }
  }

  // ── AMD (ADL): saturação da cor do monitor, normalmente 0..200 com padrão 100 ──
  [UnmanagedFunctionPointer(CallingConvention.StdCall)] delegate IntPtr AdlMalloc(int size);
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int AdlCreate(AdlMalloc cb, int connectedOnly, out IntPtr ctx);
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int AdlNumAdapters(IntPtr ctx, out int n);
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int AdlAdapterInfo(IntPtr ctx, IntPtr buf, int size);
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int AdlDisplayInfo(IntPtr ctx, int adapter, out int num, out IntPtr info, int force);
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int AdlColorGet(IntPtr ctx, int adapter, int display, int type, out int cur, out int def, out int min, out int max, out int step);
  [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int AdlColorSet(IntPtr ctx, int adapter, int display, int type, int cur);
  const int ADL_SATURATION = 8, ADL_ADAPTERINFO = 1572, ADL_DISPLAYINFO = 552;
  static readonly AdlMalloc adlMalloc = (size) => Marshal.AllocHGlobal(size);
  static IntPtr adlCtx = IntPtr.Zero;
  static AdlNumAdapters adlNum; static AdlAdapterInfo adlInfo; static AdlDisplayInfo adlDisp; static AdlColorGet adlGet; static AdlColorSet adlSet;

  static bool AdlLoad() {
    try {
      IntPtr lib = LoadLibrary("atiadlxx.dll");
      if (lib == IntPtr.Zero) return false;
      var create = Fn<AdlCreate>(GetProcAddress(lib, "ADL2_Main_Control_Create"));
      adlNum = Fn<AdlNumAdapters>(GetProcAddress(lib, "ADL2_Adapter_NumberOfAdapters_Get"));
      adlInfo = Fn<AdlAdapterInfo>(GetProcAddress(lib, "ADL2_Adapter_AdapterInfo_Get"));
      adlDisp = Fn<AdlDisplayInfo>(GetProcAddress(lib, "ADL2_Display_DisplayInfo_Get"));
      adlGet = Fn<AdlColorGet>(GetProcAddress(lib, "ADL2_Display_Color_Get"));
      adlSet = Fn<AdlColorSet>(GetProcAddress(lib, "ADL2_Display_Color_Set"));
      if (create == null || adlNum == null || adlInfo == null || adlDisp == null || adlGet == null || adlSet == null) return false;
      IntPtr ctx;
      if (create(adlMalloc, 1, out ctx) != 0 || ctx == IntPtr.Zero) return false;
      adlCtx = ctx;
      return true;
    } catch { adlCtx = IntPtr.Zero; return false; }
  }

  // Adaptador e monitor do ADL que correspondem ao monitor do Windows (\\.\DISPLAYn).
  static bool AdlFind(string dev, out int adapter, out int display) {
    adapter = -1; display = -1;
    if (adlCtx == IntPtr.Zero || string.IsNullOrEmpty(dev)) return false;
    try {
      int n;
      if (adlNum(adlCtx, out n) != 0 || n <= 0 || n > 256) return false;
      IntPtr buf = Marshal.AllocHGlobal(ADL_ADAPTERINFO * n);
      try {
        for (int i = 0; i < ADL_ADAPTERINFO * n; i += 4) Marshal.WriteInt32(buf, i, 0);
        for (int i = 0; i < n; i++) Marshal.WriteInt32(buf, i * ADL_ADAPTERINFO, ADL_ADAPTERINFO);
        if (adlInfo(adlCtx, buf, ADL_ADAPTERINFO * n) != 0) return false;
        for (int i = 0; i < n; i++) {
          IntPtr a = IntPtr.Add(buf, i * ADL_ADAPTERINFO);
          int idx = Marshal.ReadInt32(a, 4);
          string name = Marshal.PtrToStringAnsi(IntPtr.Add(a, 536)) ?? "";
          if (!string.Equals(name, dev, StringComparison.OrdinalIgnoreCase)) continue;
          int nd; IntPtr di;
          if (adlDisp(adlCtx, idx, out nd, out di, 0) != 0 || di == IntPtr.Zero) continue;
          try {
            for (int j = 0; j < nd && j < 64; j++) {
              IntPtr d = IntPtr.Add(di, j * ADL_DISPLAYINFO);
              int logical = Marshal.ReadInt32(d, 0), logAdapter = Marshal.ReadInt32(d, 8), value = Marshal.ReadInt32(d, 548);
              if ((value & 3) == 3 && logAdapter == idx) { adapter = idx; display = logical; return true; }
            }
          } finally { Marshal.FreeHGlobal(di); }
        }
      } finally { Marshal.FreeHGlobal(buf); }
    } catch { }
    return false;
  }

  // ── Filtro de cor do Windows (qualquer placa, vale para a tela toda) ──
  [DllImport("Magnification.dll")] static extern bool MagInitialize();
  [DllImport("Magnification.dll")] static extern bool MagSetFullscreenColorEffect(float[] effect);
  static int magState = 0; // 0 não tentou, 1 pronto, -1 indisponível
  static bool MagReady() {
    if (magState == 0) { try { magState = MagInitialize() ? 1 : -1; } catch { magState = -1; } }
    return magState == 1;
  }
  // Saturação que preserva o brilho (pesos de luminância do Rec. 709).
  static float[] SatMatrix(double s) {
    double lr = 0.2126, lg = 0.7152, lb = 0.0722;
    float a = (float)((1 - s) * lr), b = (float)((1 - s) * lg), c = (float)((1 - s) * lb), S = (float)s;
    return new float[] { a + S, a, a, 0, 0,  b, b + S, b, 0, 0,  c, c, c + S, 0, 0,  0, 0, 0, 1, 0,  0, 0, 0, 0, 1 };
  }
  static bool MagSet(double s) { try { return MagReady() && MagSetFullscreenColorEffect(SatMatrix(s)); } catch { return false; } }

  // ── Brilho do escuro (gama) e temperatura: curva de cor do monitor (qualquer placa) ──
  // A curva nova é aplicada POR CIMA da que o monitor já tem (perfil de cor calibrado continua
  // valendo). Com HDR ligado o Windows ignora a curva.
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateDC(string drv, string dev, string o, IntPtr m);
  [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr h);
  [DllImport("gdi32.dll")] static extern bool GetDeviceGammaRamp(IntPtr h, ushort[] r);
  [DllImport("gdi32.dll")] static extern bool SetDeviceGammaRamp(IntPtr h, ushort[] r);
  class RampState { public string Dev = ""; public ushort[] Orig; public int Gamma = -1, Temp; }
  static RampState ramp;
  static string rampFailDev = ""; static long rampFailUntil;

  static bool RampIO(string dev, ushort[] r, bool write) {
    if (string.IsNullOrEmpty(dev) || dev == "*") return false;
    IntPtr dc = CreateDC(null, dev, null, IntPtr.Zero);
    if (dc == IntPtr.Zero) return false;
    try { return write ? SetDeviceGammaRamp(dc, r) : GetDeviceGammaRamp(dc, r); } catch { return false; } finally { DeleteDC(dc); }
  }
  // gamma 0..100 = 1,0 a 1,6 (clareia as partes escuras); temp -50 (quente) a +50 (fria).
  static ushort[] RampBuild(ushort[] orig, int gamma, int temp) {
    double g = 1.0 + 0.6 * gamma / 100.0, t = temp / 50.0;
    double[] k = t >= 0 ? new double[] { 1 - 0.12 * t, 1 - 0.04 * t, 1.0 } : new double[] { 1.0, 1 + 0.08 * t, 1 + 0.25 * t };
    var r = new ushort[768];
    for (int c = 0; c < 3; c++) for (int i = 0; i < 256; i++) {
      double x = Math.Min(1.0, Math.Pow(i / 255.0, 1.0 / g) * k[c]) * 255.0;
      int a = (int)Math.Floor(x), b = Math.Min(255, a + 1);
      double f = x - a;
      r[c * 256 + i] = (ushort)Math.Round(orig[c * 256 + a] * (1 - f) + orig[c * 256 + b] * f);
    }
    return r;
  }
  static string RampB64(ushort[] r) { var b = new byte[1536]; Buffer.BlockCopy(r, 0, b, 0, 1536); return Convert.ToBase64String(b); }

  static void RestoreRamp() {
    if (ramp == null) return;
    bool ok = RampIO(ramp.Dev, ramp.Orig, true);
    Out("GDZ_VIB|off|ramp|" + ramp.Dev + "|0|" + (ok ? 1 : 0));
    ramp = null;
  }

  static void ApplyRamp(int gamma, int temp, string dev) {
    if ((gamma <= 0 && temp == 0) || string.IsNullOrEmpty(dev)) { RestoreRamp(); return; }
    if (ramp != null && ramp.Dev != dev) RestoreRamp();
    if (ramp != null && ramp.Gamma == gamma && ramp.Temp == temp) return;
    bool first = ramp == null;
    if (first) {
      if (dev == rampFailDev && Now() < rampFailUntil) return;
      var orig = new ushort[768];
      if (!RampIO(dev, orig, false)) { rampFailDev = dev; rampFailUntil = Now() + 5000; Out("GDZ_ERR|O Windows não deixou ler a curva de cor deste monitor (" + dev + ")."); return; }
      ramp = new RampState { Dev = dev, Orig = orig };
    }
    if (RampIO(dev, RampBuild(ramp.Orig, gamma, temp), true)) {
      ramp.Gamma = gamma; ramp.Temp = temp;
      if (first) Out("GDZ_VIB|on|ramp|" + dev + "|" + RampB64(ramp.Orig));
    } else {
      Out("GDZ_ERR|O Windows recusou mudar o brilho deste monitor (com HDR ligado ele não deixa).");
      if (first) ramp = null;
      rampFailDev = dev; rampFailUntil = Now() + 5000;
    }
  }

  // ── Estado ──
  class Applied { public string Kind = "", Dev = ""; public IntPtr Disp; public int Adapter, Display, Orig, Min, Max, Pct = -1; }
  static Applied cur;
  static readonly Queue<string> inbox = new Queue<string>();
  static volatile bool eof;
  static readonly object outLock = new object();
  static Regex games;
  static bool vibOn; static int vibPct, vibGamma, vibTemp;
  static int prevPct, prevGamma, prevTemp; static long prevUntil; static string prevDev = "";
  static string failDev = ""; static long failUntil;
  static readonly Stopwatch clock = Stopwatch.StartNew();
  static long Now() { return clock.ElapsedMilliseconds; }

  static void Out(string s) { lock (outLock) { Console.Out.WriteLine(s); Console.Out.Flush(); } }
  static int Pct(string s) { int v; return int.TryParse(s, out v) ? Math.Max(0, Math.Min(100, v)) : 0; }
  static int Temp(string s) { int v; return int.TryParse(s, out v) ? Math.Max(-50, Math.Min(50, v)) : 0; }
  static string Arg(string[] p, int i) { return p.Length > i ? p[i] : ""; }
  static int Target(Applied x, int pct) { return x.Orig + (int)Math.Round((Math.Max(x.Orig, x.Max) - x.Orig) * pct / 100.0); }

  static Applied Open(string dev) {
    IntPtr disp; NvDvcInfo inf;
    if (NvRead(dev, out disp, out inf))
      return new Applied { Kind = "nv", Dev = dev, Disp = disp, Orig = inf.current, Min = inf.min, Max = inf.max };
    int a, d, c, def, mn, mx, st;
    if (AdlFind(dev, out a, out d) && adlGet(adlCtx, a, d, ADL_SATURATION, out c, out def, out mn, out mx, out st) == 0 && mx > mn)
      return new Applied { Kind = "amd", Dev = dev, Adapter = a, Display = d, Orig = c, Min = mn, Max = mx };
    if (MagReady()) return new Applied { Kind = "mag", Dev = "*", Orig = 0 };
    return null;
  }

  static bool Set(Applied x, int pct) {
    try {
      if (x.Kind == "nv") return nvSet(x.Disp, 0, Target(x, pct)) == 0;
      if (x.Kind == "amd") return adlSet(adlCtx, x.Adapter, x.Display, ADL_SATURATION, Target(x, pct)) == 0;
      return MagSet(1.0 + pct / 100.0);
    } catch { return false; }
  }

  static void Restore() {
    if (cur == null) return;
    bool ok;
    try {
      ok = cur.Kind == "nv" ? nvSet(cur.Disp, 0, cur.Orig) == 0
         : cur.Kind == "amd" ? adlSet(adlCtx, cur.Adapter, cur.Display, ADL_SATURATION, cur.Orig) == 0
         : MagSet(1.0);
    } catch { ok = false; }
    Out("GDZ_VIB|off|" + cur.Kind + "|" + cur.Dev + "|" + cur.Orig + "|" + (ok ? 1 : 0));
    cur = null;
  }

  static void Apply(int pct, string dev) {
    if (pct <= 0 || string.IsNullOrEmpty(dev)) { Restore(); return; }
    if (cur != null && cur.Kind != "mag" && cur.Dev != dev) Restore();
    if (cur != null && cur.Pct == pct) return;
    if (cur == null) {
      if (dev == failDev && Now() < failUntil) return;
      cur = Open(dev);
      if (cur == null) { failDev = dev; failUntil = Now() + 5000; Out("GDZ_ERR|Nenhum jeito de mudar as cores neste monitor (" + dev + ")."); return; }
    }
    bool first = cur.Pct < 0;
    if (Set(cur, pct)) {
      cur.Pct = pct;
      if (first) Out("GDZ_VIB|on|" + cur.Kind + "|" + cur.Dev + "|" + cur.Orig);
    } else {
      Out("GDZ_ERR|O driver recusou a mudança de cor (" + cur.Kind + ").");
      if (first) cur = null;
      failDev = dev; failUntil = Now() + 5000;
    }
  }

  // A tela do jogo inteira: cor (driver ou filtro do Windows) e curva do monitor (gama e temperatura).
  static void ApplyLook(int sat, int gamma, int temp, string dev) {
    Apply(sat, dev);
    ApplyRamp(gamma, temp, dev);
  }
  static void RestoreAll() { Restore(); RestoreRamp(); }

  // Volta um valor que ficou aplicado de uma execução anterior (o GDZ fechou no meio do jogo).
  static void RestoreOld(string kind, string dev, string orig) {
    if (kind == "ramp") {
      bool rok = false;
      try {
        byte[] b = Convert.FromBase64String(orig);
        if (b.Length == 1536) { var r = new ushort[768]; Buffer.BlockCopy(b, 0, r, 0, 1536); rok = RampIO(dev, r, true); }
      } catch { }
      Out("GDZ_VIB|restored|ramp|" + dev + "|0|" + (rok ? 1 : 0));
      return;
    }
    int v; if (!int.TryParse(orig, out v)) return;
    bool ok = false;
    try {
      if (kind == "nv") { IntPtr disp; NvDvcInfo inf; if (NvRead(dev, out disp, out inf)) ok = nvSet(disp, 0, v) == 0; }
      else if (kind == "amd") { int a, d; if (AdlFind(dev, out a, out d)) ok = adlSet(adlCtx, a, d, ADL_SATURATION, v) == 0; }
    } catch { }
    Out("GDZ_VIB|restored|" + kind + "|" + dev + "|" + v + "|" + (ok ? 1 : 0));
  }

  static Regex Patterns(string list) {
    var parts = new List<string>();
    foreach (string raw in (list ?? "").Split(';')) {
      string p = raw.Trim().ToLowerInvariant();
      if (p.Length == 0 || p.Length > 80) continue;
      parts.Add(Regex.Escape(p).Replace("\\*", ".*"));
    }
    return parts.Count == 0 ? null : new Regex("^(?:" + string.Join("|", parts.ToArray()) + ")$", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
  }

  // true = encerrar
  static bool Handle(string line) {
    string[] p = (line ?? "").Trim().Split('|');
    switch (p[0]) {
      case "games": games = Patterns(p.Length > 1 ? p[1] : ""); fgKey = null; break;
      // vib|ligado|cor|gama|temperatura
      case "vib": vibOn = Arg(p, 1) == "1"; vibPct = Pct(Arg(p, 2)); vibGamma = Pct(Arg(p, 3)); vibTemp = Temp(Arg(p, 4)); break;
      // preview|cor|gama|temperatura|ms
      case "preview":
        prevPct = Pct(Arg(p, 1)); prevGamma = Pct(Arg(p, 2)); prevTemp = Temp(Arg(p, 3));
        int ms; prevUntil = Now() + (int.TryParse(Arg(p, 4), out ms) ? Math.Max(0, Math.Min(10000, ms)) : 3000);
        prevDev = MonitorDevice(GetForegroundWindow()); // o monitor onde está o GDZ, que pediu o teste
        break;
      case "restore":
        if (p.Length > 1) foreach (string item in p[1].Split(';')) {
          string[] f = item.Split(',');
          if (f.Length == 3) RestoreOld(f[0], f[1], f[2]);
        }
        break;
      case "quit": return true;
    }
    return false;
  }

  static string fgKey; static bool fgGame; static string fgDev = "";

  public static void Run() {
    bool nv = NvLoad(), amd = AdlLoad();
    Out("GDZ_READY|" + (nv ? 1 : 0) + "|" + (amd ? 1 : 0));
    var reader = new Thread(() => {
      try { string l; while ((l = Console.In.ReadLine()) != null) lock (inbox) inbox.Enqueue(l); } catch { }
      eof = true;
    });
    reader.IsBackground = true;
    reader.Start();
    uint lastPid = 0; string lastName = "";
    while (true) {
      string[] cmds;
      lock (inbox) { cmds = inbox.ToArray(); inbox.Clear(); }
      foreach (string c in cmds) if (Handle(c)) { RestoreAll(); return; }
      if (eof) { RestoreAll(); return; }

      IntPtr h = GetForegroundWindow();
      uint pid = 0;
      if (h != IntPtr.Zero) GetWindowThreadProcessId(h, out pid);
      if (pid != lastPid) { lastPid = pid; lastName = pid != 0 ? ProcName(pid) : ""; }
      bool game = games != null && lastName.Length > 0 && games.IsMatch(lastName);
      string dev = h != IntPtr.Zero ? MonitorDevice(h) : "";
      string key = (game ? "1" : "0") + "|" + lastName + "|" + dev;
      if (key != fgKey) { fgKey = key; fgGame = game; fgDev = dev; Out("GDZ_FG|" + key); }

      if (vibOn && fgGame) ApplyLook(vibPct, vibGamma, vibTemp, fgDev);
      else if (Now() < prevUntil) ApplyLook(prevPct, prevGamma, prevTemp, prevDev);
      else ApplyLook(0, 0, 0, null);
      Thread.Sleep(100);
    }
  }

}
}`;

module.exports = { CS, BOOT: "$ErrorActionPreference = 'Stop'\n$ProgressPreference = 'SilentlyContinue'\n[Console]::OutputEncoding = [Text.Encoding]::UTF8\n$b = [Console]::In.ReadLine()\nAdd-Type -TypeDefinition ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b)))\n[GDZ.Gamer]::Run()" };
