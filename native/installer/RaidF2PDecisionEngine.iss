; Raid F2P Daily Decision Engine — 1-Click Per-User Windows Installer (Inno Setup 6)
#define MyAppName "Raid F2P Daily Decision Engine"
#ifndef MyAppVersion
  #define MyAppVersion "1.2.22"
#endif
#define MyAppPublisher "Thanory-the-Dad"
#define MyAppURL "https://github.com/Thanory-the-Dad/raid-f2p-decision-engine"
#define MyAppExeName "RaidF2PDecisionEngine.exe"

[Setup]
AppId={{8E74D3C1-9B1F-4C7A-B10A-2E7B1C3D8F91}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
DefaultDirName={localappdata}\Programs\RaidF2PDecisionEngine
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\..\publish\installer
OutputBaseFilename=RaidF2PDecisionEngine-Setup
SetupIconFile=..\Raid.F2P.DecisionEngine\Assets\app.ico
UninstallDisplayIcon={app}\{#MyAppExeName}
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
CloseApplications=force
RestartApplications=no

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Create a &Desktop shortcut"; GroupDescription: "Additional shortcuts:"

[Files]
Source: "..\..\publish\decision-engine\{#MyAppExeName}"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\publish\decision-engine\README.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\publish\decision-engine\LICENSE.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\publish\decision-engine\THIRD-PARTY-NOTICES.md"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Launch {#MyAppName}"; Flags: nowait postinstall
