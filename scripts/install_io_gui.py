#!/usr/bin/env python3
"""Offline desktop preparation assistant. No USB, HTTP, radio or flash access."""
from pathlib import Path
import tkinter as tk
from tkinter import ttk, filedialog, messagebox
import os
import subprocess
import sys

import install_io



def main():
    root = tk.Tk()
    root.title("Home IO Control — Assistant d’installation")
    root.geometry("690x620")
    root.minsize(630, 560)
    style = ttk.Style(root)
    style.configure("Title.TLabel", font=("TkDefaultFont", 20, "bold"))
    style.configure("Heading.TLabel", font=("TkDefaultFont", 12, "bold"))
    shell = ttk.Frame(root, padding=22)
    shell.pack(fill="both", expand=True)
    header = ttk.Label(shell, text="Home IO Control", style="Title.TLabel")
    header.pack(anchor="w")
    progress = ttk.Label(shell, text="")
    progress.pack(anchor="w", pady=(3, 16))
    body = ttk.Frame(shell)
    body.pack(fill="both", expand=True)
    footer = ttk.Frame(shell)
    footer.pack(fill="x", pady=(14, 0))
    scenario, ssid, password, confirmation = (tk.StringVar(root) for _ in range(4))
    parent = tk.StringVar(root, value=str(Path.home()))
    folder = tk.StringVar(root, value="HomeIO-installation")
    oled = tk.BooleanVar(root, value=True)
    stage, result = 0, None

    def label(text, wrap=600, heading=False):
        widget = ttk.Label(body, text=text, wraplength=wrap, justify="left", style="Heading.TLabel" if heading else "TLabel")
        widget.pack(anchor="w", pady=(0, 10))
        return widget

    def field(name, variable, hidden=False):
        label(name)
        entry = ttk.Entry(body, textvariable=variable, show="•" if hidden else "")
        entry.pack(fill="x", pady=(0, 12))
        return entry

    def redraw():
        for widget in (*body.winfo_children(), *footer.winfo_children()):
            widget.destroy()
        progress.configure(text=f"Étape {min(stage + 1, 4)} sur 4")
        if stage == 0:
            label("Quelle est votre installation ?", heading=True)
            label("Choisissez une situation. Vous n’avez pas besoin de connaître les clés radio.")
            for value, title, explanation in (
                ("new", "Je n’ai pas de box TaHoma", "Une installation IO neuve ou des appareils utilisés uniquement avec leur télécommande. Votre clé IO sera générée automatiquement."),
                ("migration", "Je possède déjà une box TaHoma", "Récupération privée de la clé de votre propre box, puis migration des appareils. Ne réinitialisez pas vos moteurs."),
            ):
                ttk.Radiobutton(body, text=title, variable=scenario, value=value).pack(anchor="w", pady=(12, 4))
                label(explanation)
            label("Cet assistant prépare les fichiers. L’installation physique et le flash sont réalisés ensuite avec ESPHome.")
        elif stage == 1:
            label("Connecter votre passerelle au Wi-Fi", heading=True)
            label("Utilisez votre réseau Wi-Fi 2,4 GHz. Les valeurs sont conservées dans des fichiers privés sur cet ordinateur, jamais envoyées en ligne.")
            field("Nom du réseau Wi-Fi", ssid).focus_set()
            field("Mot de passe Wi-Fi", password, True)
            field("Confirmer le mot de passe", confirmation, True)
        elif stage == 2:
            label("Choisir où enregistrer les fichiers", heading=True)
            label("Sélectionnez un dossier privé sur votre ordinateur, pas un dossier GitHub ni un partage public. L’assistant créera un sous-dossier neuf.")
            row = ttk.Frame(body)
            row.pack(fill="x", pady=(0, 12))
            ttk.Entry(row, textvariable=parent).pack(side="left", fill="x", expand=True)
            def browse():
                chosen = filedialog.askdirectory(initialdir=parent.get(), parent=root)
                if chosen:
                    parent.set(chosen)
            ttk.Button(row, text="Parcourir…", command=browse).pack(side="left", padx=(8, 0))
            field("Nom du nouveau dossier", folder)
            ttk.Checkbutton(body, text="Activer l’écran OLED de ma Heltec V3", variable=oled).pack(anchor="w", pady=(8, 12))
            label("Les fichiers secrets ne sont pas chiffrés. Protégez le dossier et vérifiez ses droits d’accès. Aucun appareil ou fichier ESPHome existant ne sera modifié.")
        else:
            label("Vos fichiers sont prêts", heading=True)
            label(str(result))
            label("Ouvrez LISEZ-MOI.txt : suivez les étapes dans l’ordre pour préparer ESPHome, associer vos appareils et activer l’interface locale.")
            label("La passerelle n’a pas encore été installée. Gardez cette configuration et ses clés sur un support privé.")
            def open_guide():
                guide = result / "LISEZ-MOI.txt"
                try:
                    if os.name == "nt":
                        os.startfile(str(guide))
                    elif sys.platform == "darwin":
                        subprocess.Popen(["open", str(guide)])
                    else:
                        subprocess.Popen(["xdg-open", str(guide)])
                except OSError:
                    messagebox.showinfo("Guide", "Ouvrez LISEZ-MOI.txt dans le dossier préparé.", parent=root)
            ttk.Button(body, text="Ouvrir mon guide", command=open_guide).pack(anchor="w", pady=12)
        if stage in (1, 2):
            ttk.Button(footer, text="Retour", command=back).pack(side="left")
        if stage < 3:
            ttk.Button(footer, text="Créer mes fichiers" if stage == 2 else "Continuer", command=next_step).pack(side="right")
        else:
            ttk.Button(footer, text="Terminer", command=root.destroy).pack(side="right")

    def back():
        nonlocal stage
        stage -= 1
        redraw()

    def next_step():
        nonlocal stage, result
        if stage == 0 and not scenario.get():
            messagebox.showinfo("Votre installation", "Choisissez une des deux situations.", parent=root)
            return
        if stage == 1:
            if not install_io.valid_text(ssid.get(), 1, 32) or not install_io.valid_wifi_password(password.get()) or password.get() != confirmation.get():
                messagebox.showerror("Wi-Fi", "Vérifiez le nom du réseau et les deux mots de passe (8 caractères minimum).", parent=root)
                return
        if stage == 2:
            try:
                result = install_io.prepare_from_form(parent.get(), folder.get(), scenario.get(), ssid.get(), password.get(), confirmation.get(), oled.get())
            except ValueError as exc:
                messagebox.showerror("Préparation", str(exc), parent=root)
                return
            ssid.set("")
            password.set("")
            confirmation.set("")
        stage += 1
        redraw()

    redraw()
    root.mainloop()


if __name__ == "__main__":
    main()
