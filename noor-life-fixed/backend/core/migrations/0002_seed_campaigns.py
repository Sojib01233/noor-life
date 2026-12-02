from decimal import Decimal
from django.db import migrations


def seed(apps, schema_editor):
    Campaign = apps.get_model("core", "Campaign")
    for kind in (21, 40):
        Campaign.objects.get_or_create(kind=kind, defaults={"entry_fee": Decimal("100"), "is_active": True})


class Migration(migrations.Migration):
    dependencies = [("core", "0001_initial")]
    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]
