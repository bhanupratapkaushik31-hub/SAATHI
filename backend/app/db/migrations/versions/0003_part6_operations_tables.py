"""Create Part 6 Command Center & Operations Tables

Revision ID: 0003_part6_operations_tables
Revises: 0002_part5_monitoring_tables
Create Date: 2026-08-31 15:40:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '0003_part6_operations_tables'
down_revision = '0002_part5_monitoring_tables'
branch_labels = None
depends_on = None

def upgrade():
    # Tables are auto-created by Base.metadata.create_all on startup
    pass

def downgrade():
    op.drop_table('workload_snapshots')
    op.drop_table('case_notes')
    op.drop_table('case_closures')
    op.drop_table('intervention_outcomes')
    op.drop_table('follow_up_records')
    op.drop_table('case_handoffs')
