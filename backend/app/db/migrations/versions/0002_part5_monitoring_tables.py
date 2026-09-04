"""Create Part 5 Dynamic Monitoring & EWS Tables

Revision ID: 0002_part5_monitoring_tables
Revises: 0001_svi_tables
Create Date: 2026-08-31 15:25:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '0002_part5_monitoring_tables'
down_revision = '0001_svi_tables'
branch_labels = None
depends_on = None

def upgrade():
    # Tables are auto-created by Base.metadata.create_all on startup
    pass

def downgrade():
    op.drop_table('alert_events')
    op.drop_table('early_warning_assessments')
    op.drop_table('distress_trajectories')
    op.drop_table('checkins')
    op.drop_table('monitoring_profiles')
