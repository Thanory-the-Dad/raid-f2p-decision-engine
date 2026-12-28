using System.Diagnostics;
using Newtonsoft.Json;

namespace Raid.F2P.LiveSync;

public sealed record RaidInstallInfo(string BinaryDirectory, string? Version);

/// <summary>
/// Locates Raid: Shadow Legends binaries (GameAssembly.dll + global-metadata.dat)
/// without depending on Raid.Toolkit.Loader or Win32 Registry APIs.
/// </summary>
public static class PlariumPlayLocator
{
    private sealed class GameStorageEntry
    {
        public string? InstallationPath { get; set; }
        [JsonProperty("InsalledGames")]
        public Dictionary<string, string>? InstalledGames { get; set; }
    }

    private sealed class GameStorage
    {
        public Dictionary<string, GameStorageEntry>? InstalledGames { get; set; }
    }

    public static RaidInstallInfo FindRaidInstall()
    {
        // 1. If Raid.exe is already running, read its exact directory (works for any custom drive/path)
        try
        {
            var proc = Process.GetProcessesByName("Raid").FirstOrDefault();
            string? exePath = proc?.MainModule?.FileName;
            if (!string.IsNullOrEmpty(exePath))
            {
                string? dir = Path.GetDirectoryName(exePath);
                if (!string.IsNullOrEmpty(dir) && File.Exists(Path.Combine(dir, "GameAssembly.dll")))
                    return new RaidInstallInfo(dir, TryReadVersionFromStorage());
            }
        }
        catch { }

        // 2. Modern Plarium Play gamestorage.gsfn under %LOCALAPPDATA%\PlariumPlay
        string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        if (!string.IsNullOrEmpty(localAppData))
        {
            string ppDir = Path.Combine(localAppData, "PlariumPlay");
            string storagePath = Path.Combine(ppDir, "gamestorage.gsfn");
            if (File.Exists(storagePath))
            {
                try
                {
                    var storage = JsonConvert.DeserializeObject<GameStorage>(File.ReadAllText(storagePath));
                    if (storage?.InstalledGames != null && storage.InstalledGames.TryGetValue("101", out var entry))
                    {
                        string? ver = null;
                        entry.InstalledGames?.TryGetValue("raid-shadow-legends", out ver);
                        string baseDir = !string.IsNullOrEmpty(entry.InstallationPath)
                            ? entry.InstallationPath
                            : Path.Combine(ppDir, "StandAloneApps");

                        foreach (string cand in new[]
                        {
                            Path.Combine(baseDir, "raid-shadow-legends", "build"),
                            !string.IsNullOrEmpty(ver) ? Path.Combine(baseDir, "raid-shadow-legends", ver) : "",
                            Path.Combine(baseDir, "build"),
                            baseDir,
                        })
                        {
                            if (!string.IsNullOrEmpty(cand) && File.Exists(Path.Combine(cand, "GameAssembly.dll")))
                                return new RaidInstallInfo(cand, ver);
                        }
                    }
                }
                catch { }
            }

            // 3. Direct standard fallback
            string std = Path.Combine(ppDir, "StandAloneApps", "raid-shadow-legends", "build");
            if (File.Exists(Path.Combine(std, "GameAssembly.dll")))
                return new RaidInstallInfo(std, null);
        }

        throw new FileNotFoundException(
            "Could not auto-detect Raid: Shadow Legends install folder. " +
            "Launch Raid first or pass --game-dir <path-to-Raid-build-folder>.");
    }

    private static string? TryReadVersionFromStorage()
    {
        try
        {
            string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string storagePath = Path.Combine(localAppData, "PlariumPlay", "gamestorage.gsfn");
            if (!File.Exists(storagePath)) return null;
            var storage = JsonConvert.DeserializeObject<GameStorage>(File.ReadAllText(storagePath));
            if (storage?.InstalledGames != null
                && storage.InstalledGames.TryGetValue("101", out var entry)
                && entry.InstalledGames != null
                && entry.InstalledGames.TryGetValue("raid-shadow-legends", out var ver))
                return ver;
        }
        catch { }
        return null;
    }
}
