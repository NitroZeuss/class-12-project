import os
import sys

# Project directory
path = '/home/adwait112/class-12-project'

if path not in sys.path:
    sys.path.insert(0, path)

# Django settings
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cinibook.settings')

from django.core.wsgi import get_wsgi_application

application = get_wsgi_application()