-- 初始化17个部门数据
INSERT INTO departments (code, name, category, display_order) VALUES
('①', '分公司领导、副总工程师、专家委员会', 'leadership', 1),
('②', '党群工作部', 'functional', 2),
('③', '综合办公室', 'functional', 3),
('④', '设计管理部', 'leadership', 4),
('⑤', '人力资源部', 'functional', 5),
('⑥', '财务部', 'functional', 6),
('⑦', '技术质量部', 'functional', 7),
('⑧', '档案信息中心', 'functional', 8),
('⑨', '纪检监督部', 'functional', 9),
('⑩', '核电工艺所', 'production', 10),
('⑪', '电气自动化所', 'production', 11),
('⑫', '建筑结构所', 'production', 12),
('⑬', '电力工程研究设计所', 'production', 13),
('⑭', '核工程研究设计所', 'production', 14),
('⑮', '工程经济所', 'production', 15),
('⑯', '工程部', 'production', 16),
('⑰', '其他', 'functional', 17)
ON CONFLICT (code) DO NOTHING;

