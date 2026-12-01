CREATE TABLE user_screen_permissions (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    permission_key VARCHAR(64) NOT NULL,
    PRIMARY KEY (user_id, permission_key)
);

CREATE INDEX idx_user_screen_permissions_user_id ON user_screen_permissions(user_id);
