package com.nexus.achievements

import androidx.compose.ui.res.stringResource
import com.nexus.achievements.R
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Handshake
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.MilitaryTech
import androidx.compose.material.icons.filled.RocketLaunch
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.WbSunny
import androidx.compose.material.icons.filled.Work
import androidx.compose.material.icons.filled.WorkspacePremium
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.nexus.designsystem.component.NexusCard
import com.nexus.designsystem.theme.nexus

@Composable
internal fun RecentUnlocksSection(unlocks: List<RecentUnlock>) {
    Column {
        Text(text = stringResource(R.string.text_recent_unlocks),
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.padding(bottom = 12.dp),
        )

        LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            items(unlocks, key = { it.badgeId }) { unlock ->
                RecentUnlockCard(unlock = unlock)
            }
        }
    }
}

@Composable
private fun RecentUnlockCard(unlock: RecentUnlock) {
    NexusCard(
        modifier = Modifier.width(140.dp),
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(
                imageVector = unlock.icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(28.dp),
            )
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = unlock.title,
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.SemiBold,
                textAlign = TextAlign.Center,
                maxLines = 1,
            )
            Text(
                text = unlock.timestamp,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

internal fun badgeIcon(type: com.nexus.domain.model.AchievementType): ImageVector = when (type) {
    com.nexus.domain.model.AchievementType.FIRST_INTERNSHIP -> Icons.Default.Work
    com.nexus.domain.model.AchievementType.FIRST_CERTIFICATION -> Icons.Default.WorkspacePremium
    com.nexus.domain.model.AchievementType.STREAK_7 -> Icons.Default.LocalFireDepartment
    com.nexus.domain.model.AchievementType.STREAK_30 -> Icons.Default.RocketLaunch
    com.nexus.domain.model.AchievementType.TEN_APPLICATIONS -> Icons.Default.Send
    com.nexus.domain.model.AchievementType.FIVE_CERTS -> Icons.Default.MilitaryTech
    com.nexus.domain.model.AchievementType.MASTER_CODER -> Icons.Default.EmojiEvents
    com.nexus.domain.model.AchievementType.NETWORKER -> Icons.Default.Handshake
    com.nexus.domain.model.AchievementType.EARLY_BIRD -> Icons.Default.WbSunny
    com.nexus.domain.model.AchievementType.NIGHT_OWL -> Icons.Default.DarkMode
}
