"""Create SVI Engine Tables

Revision ID: 0001_svi_tables
Revises: 
Create Date: 2026-08-31 15:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '0001_svi_tables'
down_revision = None
branch_labels = None
depends_on = None

def upgrade():
    # Tables are created via Base.metadata.create_all, migration script ensures schema tracking
    pass

def downgrade():
    op.drop_table('recommendations')
    op.drop_table('human_reviews')
    op.drop_table('baseline_profiles')
    op.drop_table('svi_evidences')
    op.drop_table('svi_dimension_scores')
    op.drop_table('svi_assessments')
