package com.nexus.app

import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.navigation.NavBackStackEntry
import androidx.navigation.NavGraphBuilder
import androidx.navigation.NavHostController
import androidx.navigation.compose.composable
import androidx.navigation.toRoute
import com.nexus.achievements.AchievementsScreen
import com.nexus.achievements.LeaderboardScreen
import com.nexus.ai.AIChatScreen
import com.nexus.ai.AIHubScreen
import com.nexus.ai.AIResumeAnalyzerScreen
import com.nexus.ai.CareerInsightsScreen
import com.nexus.ai.InterviewCoachScreen
import com.nexus.ai.LinkedInPostScreen
import com.nexus.ai.ResearchScreen
import com.nexus.ai.RoadmapGeneratorScreen
import com.nexus.ai.SkillGapScreen
import com.nexus.applications.ApplicationsScreen
import com.nexus.careermirror.CareerMirrorScreen
import com.nexus.certifications.CertificationBrowserScreen
import com.nexus.certifications.CertificationDetailScreen
import com.nexus.cohortintelligence.CohortIntelligenceScreen
import com.nexus.community.CommunityScreen
import com.nexus.designsystem.theme.NexusTransitions
import com.nexus.explore.ExploreScreen
import com.nexus.explore.HackathonDetailScreen
import com.nexus.goals.GoalsScreen
import com.nexus.growth.DSATrackerScreen
import com.nexus.growth.GrowthScreen
import com.nexus.growth.NexusArenaScreen
import com.nexus.growth.NexusOracleScreen
import com.nexus.home.HomeScreen
import com.nexus.interviewlog.InterviewLogScreen
import com.nexus.internships.InternshipDetailScreen
import com.nexus.internships.InternshipListScreen
import com.nexus.notifications.NotificationsScreen
import com.nexus.placementforecast.PlacementForecastScreen
import com.nexus.portfolio.PortfolioScreen
import com.nexus.productivity.ProductivityScreen
import com.nexus.profile.ProfileScreen
import com.nexus.search.SearchScreen
import com.nexus.settings.SettingsScreen
import com.nexus.tribe.TribeScreen

/** HOME, EXPLORE, AI HUB and GROWTH — separated so the graph reads by section. */
internal fun NavGraphBuilder.nexusCoreDestinations(
    navController: NavHostController,
    onOpenCommandPalette: () -> Unit,
) {
        // HOME
        composable<NexusDestination.Home> {
            HomeScreen(
                onInternshipClick = { id -> navController.navigate(NexusDestination.InternshipDetail(id)) },
                onCertificationClick = { id -> navController.navigate(NexusDestination.CertificationDetail(id)) },
                onViewAllInternships = { navController.navigate(NexusDestination.InternshipList) },
                onNavigateToProductivity = { navController.navigate(NexusDestination.Productivity) },
                onNavigateToProfile = { navController.navigate(NexusDestination.Profile) },
                onNavigateToApplications = { navController.navigate(NexusDestination.Applications) },
                    onNavigateToNotifications = { navController.navigate(NexusDestination.Notifications) },
                    onOpenCommandPalette = onOpenCommandPalette,
            )
        }

        // EXPLORE
        composable<NexusDestination.Explore> {
            ExploreScreen(
                onInternshipClick = { id -> navController.navigate(NexusDestination.InternshipDetail(id)) },
                onHackathonClick = { id -> navController.navigate(NexusDestination.HackathonDetail(id)) },
                onCertificationClick = { id -> navController.navigate(NexusDestination.CertificationDetail(id)) },
                showBackArrow = false,
            )
        }
        composable<NexusDestination.HackathonDetail> { entry ->
            val dest = entry.toRoute<NexusDestination.HackathonDetail>()
            HackathonDetailScreen(hackathonId = dest.hackathonId, onBack = { navController.popBackStack() })
        }

        // AI HUB
        composable<NexusDestination.AIHub> {
            AIHubScreen(
                onToolRoute = { route ->
                    navController.navigate(
                        when (route) {
                            "chat" -> NexusDestination.AIChat
                            "resume" -> NexusDestination.AIResumeAnalyzer
                            "research" -> NexusDestination.Research
                            "roadmap" -> NexusDestination.Roadmap
                            "skillgap" -> NexusDestination.SkillGap
                            "linkedin" -> NexusDestination.LinkedInPost
                            "interview" -> NexusDestination.InterviewCoach
                            else -> NexusDestination.CareerInsights
                        },
                    )
                },
                showBackArrow = false,
            )
        }
        composable<NexusDestination.AIChat> {
            AIChatScreen(onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.AIResumeAnalyzer> {
            AIResumeAnalyzerScreen(
                onBack = { navController.popBackStack() },
                onGoPro = { navController.navigate(NexusDestination.Paywall) },
            )
        }
        composable<NexusDestination.Roadmap> {
            RoadmapGeneratorScreen(
                onBack = { navController.popBackStack() },
                onGoPro = { navController.navigate(NexusDestination.Paywall) },
            )
        }
        composable<NexusDestination.SkillGap> {
            SkillGapScreen(
                onBack = { navController.popBackStack() },
                onGoPro = { navController.navigate(NexusDestination.Paywall) },
            )
        }
        composable<NexusDestination.LinkedInPost> {
            LinkedInPostScreen(
                onBack = { navController.popBackStack() },
                onGoPro = { navController.navigate(NexusDestination.Paywall) },
            )
        }
        composable<NexusDestination.InterviewCoach> {
            InterviewCoachScreen(
                onBack = { navController.popBackStack() },
                onGoPro = { navController.navigate(NexusDestination.Paywall) },
            )
        }
        composable<NexusDestination.CareerInsights> {
            CareerInsightsScreen(
                onBack = { navController.popBackStack() },
                onGoPro = { navController.navigate(NexusDestination.Paywall) },
            )
        }

        // GROWTH
        composable<NexusDestination.Growth> {
            GrowthScreen(
                onDsaTracker = { navController.navigate(NexusDestination.DSATracker) },
                onGoals = { navController.navigate(NexusDestination.Goals) },
                onOracle = { navController.navigate(NexusDestination.Oracle) },
                onArena = { navController.navigate(NexusDestination.Arena) },
                onSkills = { navController.navigate(NexusDestination.Profile) },
                showBackArrow = false,
            )
        }
        composable<NexusDestination.DSATracker> {
            DSATrackerScreen(onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.Goals> {
            GoalsScreen(onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.Oracle> {
            NexusOracleScreen(onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.Arena> {
            NexusArenaScreen(onBack = { navController.popBackStack() })
        }

}

/** Everything past the GROWTH group; the split is by size, not by behaviour. */
internal fun NavGraphBuilder.nexusLegacyDestinations(
    navController: NavHostController,
) {
        // LEGACY SCREENS
        composable<NexusDestination.InternshipList> {
            InternshipListScreen(
                onInternshipClick = { id -> navController.navigate(NexusDestination.InternshipDetail(id)) },
                onBack = { navController.popBackStack() }
            )
        }
        composable<NexusDestination.InternshipDetail> { entry ->
            val dest = entry.toRoute<NexusDestination.InternshipDetail>()
            InternshipDetailScreen(internshipId = dest.internshipId, onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.Profile> {
            ProfileScreen(
                onBack = { navController.popBackStack() },
                onSettings = { navController.navigate(NexusDestination.Settings) },
                onAchievements = { navController.navigate(NexusDestination.Achievements) },
                onLeaderboard = { navController.navigate(NexusDestination.Leaderboard) },
                onGoPro = { navController.navigate(NexusDestination.Paywall) },
                onApplications = { navController.navigate(NexusDestination.Applications) },
                onPlacementForecast = { navController.navigate(NexusDestination.PlacementForecast) },
                onCareerMirror = { navController.navigate(NexusDestination.CareerMirror) },
                onCohort = { navController.navigate(NexusDestination.CohortIntelligence) },
                onInterviewLog = { navController.navigate(NexusDestination.InterviewLog) },
                onPortfolio = { navController.navigate(NexusDestination.Portfolio) },
                onSearch = { navController.navigate(NexusDestination.Search()) },
                onCommunity = { navController.navigate(NexusDestination.Community) },
                onTribe = { navController.navigate(NexusDestination.Tribe) },
                showBackArrow = false,
            )
        }
        composable<NexusDestination.Research> {
            ResearchScreen(onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.Paywall> {
            com.nexus.paywall.PaywallScreen(
                onDismiss = { navController.popBackStack() },
                onPurchased = { navController.popBackStack() },
            )
        }
        composable<NexusDestination.Achievements> {
            AchievementsScreen(
                onBack = { navController.popBackStack() },
                onSettings = { navController.navigate(NexusDestination.Settings) },
            )
        }
        composable<NexusDestination.Leaderboard> {
            LeaderboardScreen(
                onBack = { navController.popBackStack() },
                onOpenArena = { navController.navigate(NexusDestination.Arena) },
            )
        }
        composable<NexusDestination.Notifications> {
            NotificationsScreen(onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.CertificationBrowser> {
            CertificationBrowserScreen(
                onBack = { navController.popBackStack() },
                onCertClick = { id -> navController.navigate(NexusDestination.CertificationDetail(id)) }
            )
        }
        composable<NexusDestination.Productivity> {
            ProductivityScreen(onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.Settings> {
            SettingsScreen(
                onBack = { navController.popBackStack() },
                onGoPro = { navController.navigate(NexusDestination.Paywall) },
            )
        }
        composable<NexusDestination.CertificationDetail> { entry ->
            val dest = entry.toRoute<NexusDestination.CertificationDetail>()
            CertificationDetailScreen(certId = dest.certId, onBack = { navController.popBackStack() })
        }

        // CAREER INTELLIGENCE & COMMUNITY
        composable<NexusDestination.Applications> {
            ApplicationsScreen(onNavigateBack = { navController.popBackStack() })
        }
        composable<NexusDestination.CareerMirror> {
            CareerMirrorScreen(onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.CohortIntelligence> {
            CohortIntelligenceScreen(onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.Community> {
            CommunityScreen(
                onBack = { navController.popBackStack() },
                onOpenCohort = { navController.navigate(NexusDestination.CohortIntelligence) },
                onOpenTribe = { navController.navigate(NexusDestination.Tribe) },
                onOpenHackathon = { hackathonId ->
                    navController.navigate(NexusDestination.HackathonDetail(hackathonId))
                },
            )
        }
        composable<NexusDestination.InterviewLog> {
            InterviewLogScreen(onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.PlacementForecast> {
            PlacementForecastScreen(onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.Portfolio> {
            PortfolioScreen(onBack = { navController.popBackStack() })
        }
        composable<NexusDestination.Search> { entry ->
            SearchScreen(
                onBack = { navController.popBackStack() },
                onResultClick = { id -> navController.navigate(NexusDestination.InternshipDetail(id)) },
                initialQuery = entry.toRoute<NexusDestination.Search>().initialQuery,
            )
        }
        composable<NexusDestination.Tribe> {
            TribeScreen(onBack = { navController.popBackStack() })
        }
}

/** What arrives on a page change: peers fade-lift, a detail slides in from
 *  its parent, and reduced motion swaps instantly — the hop itself carries
 *  the meaning, so no movement is added on top of it. */
internal fun navEnter(
    reducedMotion: Boolean,
    isTopLevel: (NavBackStackEntry) -> Boolean,
    backward: Boolean = false,
): AnimatedContentTransitionScope<NavBackStackEntry>.() -> EnterTransition = {
    when {
        reducedMotion -> EnterTransition.None
        isTopLevel(initialState) && isTopLevel(targetState) -> NexusTransitions.peerEnter()
        backward -> NexusTransitions.backwardEnter()
        else -> NexusTransitions.forwardEnter()
    }
}

/** What leaves on a page change — the mirror of [navEnter]. */
internal fun navExit(
    reducedMotion: Boolean,
    isTopLevel: (NavBackStackEntry) -> Boolean,
    backward: Boolean = false,
): AnimatedContentTransitionScope<NavBackStackEntry>.() -> ExitTransition = {
    when {
        reducedMotion -> ExitTransition.None
        isTopLevel(initialState) && isTopLevel(targetState) -> NexusTransitions.peerExit()
        backward -> NexusTransitions.backwardExit()
        else -> NexusTransitions.forwardExit()
    }
}
