# Puts the chosen launcher icon (192x192) in place. It is drawn by ../pixel-art/app-icon/build.py (option C, burning d20).
import shutil
shutil.copyfile('../pixel-art/app-icon/C_d20.png', 'res/mipmap-xxxhdpi/ic_launcher.png')
print('icon ok')
