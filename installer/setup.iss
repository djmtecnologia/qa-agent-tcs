; QA Agent TCS - Inno Setup Script
; Instalador Windows para o sistema de automação DevOps
; Versão 1.0.0

#define MyAppName "QA Agent TCS"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "CS Compusoftware"
#define MyAppURL "https://cscompusoftware.com.br"
#define MyAppExeName "qa-agent-tcs.exe"

[Setup]
AppId={{B8F7A9D2-4C3E-4A1B-9F2D-8E6C5D4A3B2C}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}
DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
AllowNoIcons=yes
LicenseFile=LICENSE.txt
OutputDir=installer\output
OutputBaseFilename=QAAgentTCS-Setup-{#MyAppVersion}
SetupIconFile=public\icon.ico
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
ArchitecturesInstallIn64BitMode=x64

[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked
Name: "quicklaunchicon"; Description: "{cm:CreateQuickLaunchIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked; OnlyBelowVersion: 6.1; Check: not IsAdminInstallMode

[Files]
Source: "dist\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: ".env.example"; DestDir: "{app}"; DestName: ".env"; Flags: onlyifdoesntexist
Source: "README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "docs\*"; DestDir: "{app}\docs"; Flags: ignoreversion recursesubdirs

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\{cm:ProgramOnTheWeb,{#MyAppName}}"; Filename: "{#MyAppURL}"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon
Name: "{userappdata}\Microsoft\Internet Explorer\Quick Launch\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: quicklaunchicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent

[Code]
var
  EnvConfigPage: TInputQueryWizardPage;
  JediHostEdit, JediUserEdit, JediPassEdit, JediNameEdit: TEdit;
  NeonDbUrlEdit: TEdit;

procedure InitializeWizard;
begin
  { Página de configuração de ambiente }
  EnvConfigPage := CreateInputQueryPage(wpSelectDir,
    'Configuração de Banco de Dados',
    'Configurar conexões Oracle JEDI e Neon PostgreSQL',
    'Por favor, insira as informações de conexão. ' +
    'Você pode alterar essas configurações depois editando o arquivo .env');

  EnvConfigPage.Add('Oracle JEDI - Host:', False);
  EnvConfigPage.Add('Oracle JEDI - Usuário:', False);
  EnvConfigPage.Add('Oracle JEDI - Senha:', True);
  EnvConfigPage.Add('Oracle JEDI - Database:', False);
  EnvConfigPage.Add('Neon PostgreSQL - DATABASE_URL:', False);

  { Valores padrão }
  EnvConfigPage.Values[0] := '';
  EnvConfigPage.Values[1] := 'TIMECON';
  EnvConfigPage.Values[2] := 'TESTE';
  EnvConfigPage.Values[3] := '';
  EnvConfigPage.Values[4] := '';
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  EnvContent: string;
  EnvFilePath: string;
begin
  if CurStep = ssPostInstall then
  begin
    { Criar arquivo .env com as configurações fornecidas }
    EnvFilePath := ExpandConstant('{app}\.env');
    
    if not FileExists(EnvFilePath) then
    begin
      EnvContent := 
        '# QA Agent TCS - Configuração de Ambiente' + #13#10 +
        '# Gerado automaticamente pelo instalador' + #13#10 +
        '#' + #13#10 +
        '# Oracle JEDI (Sistema Legado)' + #13#10 +
        'JEDI_DB_HOST=' + EnvConfigPage.Values[0] + #13#10 +
        'JEDI_DB_PORT=1521' + #13#10 +
        'JEDI_DB_USER=' + EnvConfigPage.Values[1] + #13#10 +
        'JEDI_DB_PASS=' + EnvConfigPage.Values[2] + #13#10 +
        'JEDI_DB_NAME=' + EnvConfigPage.Values[3] + #13#10 +
        '#' + #13#10 +
        '# Neon PostgreSQL (Novo Sistema)' + #13#10 +
        'DATABASE_URL=' + EnvConfigPage.Values[4] + #13#10 +
        '#' + #13#10 +
        '# Configurações Git' + #13#10 +
        'GIT_AUTHOR_NAME=QA Agent TCS' + #13#10 +
        'GIT_AUTHOR_EMAIL=devops@cscompusoftware.com.br' + #13#10 +
        '#' + #13#10 +
        '# Terminal Server' + #13#10 +
        'TS_HOST=172.16.35.164' + #13#10 +
        'TS_USER=csdesenv\\csdsk0001' + #13#10 +
        'TS_PASS=TimePec@#2024' + #13#10 +
        '#' + #13#10 +
        '# Métricas' + #13#10 +
        'ENABLE_METRICS=true' + #13#10 +
        'METRICS_RETENTION_DAYS=90' + #13#10 +
        '#' + #13#10 +
        'NODE_ENV=production' + #13#10;

      SaveStringToFile(EnvFilePath, EnvContent, False);
    end;
  end;
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  Result := True;
  
  if CurPageID = EnvConfigPage.ID then
  begin
    { Validar que pelo menos o host Oracle foi preenchido }
    if (EnvConfigPage.Values[0] = '') then
    begin
      MsgBox('Por favor, informe o host do Oracle JEDI.', mbError, MB_OK);
      Result := False;
    end;
  end;
end;

[UninstallDelete]
Type: filesandordirs; Name: "{app}\node_modules"
Type: filesandordirs; Name: "{app}\.next"
Type: filesandordirs; Name: "{app}\logs"
